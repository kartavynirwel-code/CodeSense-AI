// ─────────────────────────────────────────────────────────────────────────────
// CodeSense AI — Jenkins Declarative Pipeline
// Replaces: .github/workflows/ci.yaml
//
// Required Jenkins Credentials (Manage Jenkins → Credentials):
//   AWS_ACCESS_KEY_ID       (Secret text)
//   AWS_SECRET_ACCESS_KEY   (Secret text)
//   AWS_ACCOUNT_ID          (Secret text)
//   GH_PAT                  (Secret text – GitHub Personal Access Token)
//   ARGOCD_SERVER           (Secret text – e.g. argocd.example.com or IP)
//   ARGOCD_AUTH_TOKEN       (Secret text – ArgoCD API token for jenkins-bot SA)
//
// Required Jenkins Plugins:
//   Pipeline, Git, Docker Pipeline, AWS Steps, Credentials Binding
// ─────────────────────────────────────────────────────────────────────────────

pipeline {
    agent any

    // ── Global environment variables ────────────────────────────────────────
    environment {
        AWS_REGION       = 'us-east-1'
        BACKEND_IMAGE    = 'codesense-backend'
        FRONTEND_IMAGE   = 'codesense-frontend'
        // ECR_REGISTRY is assembled at runtime once AWS_ACCOUNT_ID is resolved
    }

    // ── Build triggers ───────────────────────────────────────────────────────
    triggers {
        // Poll SCM every minute (replace with webhook for production)
        pollSCM('* * * * *')
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timeout(time: 45, unit: 'MINUTES')
        disableConcurrentBuilds()
        timestamps()
    }

    // ── Stages ───────────────────────────────────────────────────────────────
    stages {

        // ── 1. Checkout ──────────────────────────────────────────────────────
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    // Short commit SHA used as the Docker image tag
                    env.IMAGE_TAG = sh(script: "git rev-parse --short=8 HEAD", returnStdout: true).trim()
                    echo "Building image tag: ${env.IMAGE_TAG}"
                }
            }
        }

        // ── 2. Backend Tests ─────────────────────────────────────────────────
        stage('Backend Tests') {
            steps {
                dir('backend') {
                    sh '''
                        mvn test -B --no-transfer-progress
                    '''
                }
            }
            post {
                always {
                    // Publish JUnit test results
                    junit allowEmptyResults: true,
                          testResults: 'backend/target/surefire-reports/*.xml'

                    // Archive raw surefire reports as build artifacts
                    archiveArtifacts allowEmptyArchive: true,
                                     artifacts: 'backend/target/surefire-reports/**'
                }
            }
        }

        // ── 3. Frontend Tests & Build ────────────────────────────────────────
        stage('Frontend Tests & Build') {
            tools {
                nodejs 'NodeJS-20'   // NodeJS installation configured in Jenkins
            }
            steps {
                dir('frontend') {
                    sh '''
                        npm ci
                        npm run lint --if-present
                        npm run build
                    '''
                }
            }
        }

        // ── 4. Build & Push Docker Images to ECR ────────────────────────────
        stage('Build & Push Images') {
            // Only run on the main branch
            when {
                branch 'main'
            }
            steps {
                withCredentials([
                    string(credentialsId: 'AWS_ACCESS_KEY_ID',     variable: 'AWS_ACCESS_KEY_ID'),
                    string(credentialsId: 'AWS_SECRET_ACCESS_KEY', variable: 'AWS_SECRET_ACCESS_KEY'),
                    string(credentialsId: 'AWS_ACCOUNT_ID',        variable: 'AWS_ACCOUNT_ID')
                ]) {
                    script {
                        env.ECR_REGISTRY = "${AWS_ACCOUNT_ID}.dkr.ecr.${env.AWS_REGION}.amazonaws.com"

                        sh """
                            # Authenticate Docker with ECR
                            aws ecr get-login-password --region ${env.AWS_REGION} | \\
                                docker login --username AWS --password-stdin ${env.ECR_REGISTRY}

                            # ── Backend image ──────────────────────────────
                            docker build -t ${env.ECR_REGISTRY}/${env.BACKEND_IMAGE}:${env.IMAGE_TAG} ./backend
                            docker push      ${env.ECR_REGISTRY}/${env.BACKEND_IMAGE}:${env.IMAGE_TAG}
                            docker tag       ${env.ECR_REGISTRY}/${env.BACKEND_IMAGE}:${env.IMAGE_TAG} \\
                                             ${env.ECR_REGISTRY}/${env.BACKEND_IMAGE}:latest
                            docker push      ${env.ECR_REGISTRY}/${env.BACKEND_IMAGE}:latest

                            # ── Frontend image ─────────────────────────────
                            docker build -t ${env.ECR_REGISTRY}/${env.FRONTEND_IMAGE}:${env.IMAGE_TAG} ./frontend
                            docker push      ${env.ECR_REGISTRY}/${env.FRONTEND_IMAGE}:${env.IMAGE_TAG}
                            docker tag       ${env.ECR_REGISTRY}/${env.FRONTEND_IMAGE}:${env.IMAGE_TAG} \\
                                             ${env.ECR_REGISTRY}/${env.FRONTEND_IMAGE}:latest
                            docker push      ${env.ECR_REGISTRY}/${env.FRONTEND_IMAGE}:latest
                        """
                    }
                }
            }
        }

        // ── 5. Update K8s Manifests (GitOps) ────────────────────────────────
        stage('Update K8s Manifests') {
            // Only run on the main branch, after images are pushed
            when {
                branch 'main'
            }
            steps {
                withCredentials([
                    string(credentialsId: 'AWS_ACCOUNT_ID', variable: 'AWS_ACCOUNT_ID'),
                    string(credentialsId: 'GH_PAT',         variable: 'GH_PAT')
                ]) {
                    script {
                        env.ECR_REGISTRY = "${AWS_ACCOUNT_ID}.dkr.ecr.${env.AWS_REGION}.amazonaws.com"
                    }

                    sh """
                        # Patch backend deployment image tag
                        sed -i "s|image: .*codesense-backend:.*|image: ${env.ECR_REGISTRY}/${env.BACKEND_IMAGE}:${env.IMAGE_TAG}|" \\
                            k8s/backend-deployment.yaml

                        # Patch frontend deployment image tag
                        sed -i "s|image: .*codesense-frontend:.*|image: ${env.ECR_REGISTRY}/${env.FRONTEND_IMAGE}:${env.IMAGE_TAG}|" \\
                            k8s/frontend-deployment.yaml

                        # Commit and push if there are changes
                        git config user.name  "jenkins-bot"
                        git config user.email "jenkins-bot@codesense.ai"
                        git add k8s/backend-deployment.yaml k8s/frontend-deployment.yaml

                        if ! git diff --staged --quiet; then
                            git commit -m "ci: update image tags to ${env.IMAGE_TAG} [skip ci]"
                            git push https://x-access-token:${GH_PAT}@github.com/\$(git remote get-url origin | sed 's|https://github.com/||') HEAD:main
                        else
                            echo "No manifest changes to commit."
                        fi
                    """
                }
            }
        }

        // ── 6. ArgoCD Sync ───────────────────────────────────────────────────
        stage('ArgoCD Sync') {
            // Trigger an immediate sync after manifests are committed to Git.
            // ArgoCD automated-sync will also pick it up within ~3 min,
            // but this step makes the deploy instant and surfaces errors early.
            when {
                branch 'main'
            }
            steps {
                withCredentials([
                    string(credentialsId: 'ARGOCD_SERVER',     variable: 'ARGOCD_SERVER'),
                    string(credentialsId: 'ARGOCD_AUTH_TOKEN', variable: 'ARGOCD_AUTH_TOKEN')
                ]) {
                    sh '''
                        # ── Download ArgoCD CLI if not cached on the agent ──
                        if ! command -v argocd &> /dev/null; then
                            curl -sSL -o /usr/local/bin/argocd \\
                                https://github.com/argoproj/argo-cd/releases/latest/download/argocd-linux-amd64
                            chmod +x /usr/local/bin/argocd
                        fi

                        # ── Login using the API token (no password prompt) ──
                        argocd login "${ARGOCD_SERVER}" \\
                            --auth-token "${ARGOCD_AUTH_TOKEN}" \\
                            --grpc-web \\
                            --insecure

                        # ── Sync the application and wait for it to be healthy ──
                        argocd app sync codesense-ai \\
                            --grpc-web \\
                            --prune \\
                            --force

                        argocd app wait codesense-ai \\
                            --grpc-web \\
                            --health \\
                            --timeout 300
                    '''
                }
            }
        }
    }

    // ── Post-build notifications ─────────────────────────────────────────────
    post {
        success {
            echo "✅ Pipeline succeeded — image tag: ${env.IMAGE_TAG ?: 'N/A'}"
        }
        failure {
            echo "❌ Pipeline FAILED. Check the console output above."
        }
        always {
            // Clean workspace to keep the agent lean
            cleanWs()
        }
    }
}
