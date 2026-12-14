pipeline {
    agent any

    parameters {
        string(name: 'DOCKERHUB_NAMESPACE', defaultValue: 'muneza123', description: 'Docker Hub username')
    }

    environment {
        IMAGE = "${params.DOCKERHUB_NAMESPACE}/bmi-calculator"
        TAG   = "${env.BUILD_NUMBER}"
    }

    options {
        timestamps()
        timeout(time: 40, unit: 'MINUTES')
    }

    stages {
        stage('Build') {
            steps {
                sh 'node --version && npm --version'
                sh 'npm ci'
            }
        }

        stage('Test') {
            steps {
                sh 'npm test'
            }
        }

        stage('Security scan') {
            steps {
                // Fails the pipeline if a high or critical vulnerability is found in the dependencies
                sh 'npm audit --audit-level=high'
            }
        }

        stage('Build Docker image') {
            steps {
                sh 'docker build -t $IMAGE:$TAG -t $IMAGE:latest .'
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-creds',
                                                  usernameVariable: 'DH_USER',
                                                  passwordVariable: 'DH_PASS')]) {
                    sh 'echo "$DH_PASS" | docker login -u "$DH_USER" --password-stdin'
                    retry(3) {
                        sh 'docker push $IMAGE:$TAG'
                    }
                    retry(3) {
                        sh 'docker push $IMAGE:latest'
                    }
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG_FILE')]) {
                    sh '''
                        kubectl --kubeconfig $KUBECONFIG_FILE apply -f k8s/deployment.yaml
                        kubectl --kubeconfig $KUBECONFIG_FILE apply -f k8s/service.yaml
                        kubectl --kubeconfig $KUBECONFIG_FILE -n bmi set image deployment/bmi-calculator bmi=$IMAGE:$TAG
                        kubectl --kubeconfig $KUBECONFIG_FILE -n bmi rollout status deployment/bmi-calculator --timeout=420s
                    '''
                }
            }
        }
    }

    post {
        success { echo "Deployed $IMAGE:$TAG to Kubernetes" }
        failure { echo 'Pipeline failed - read the stage that is red' }
        always  { sh 'docker logout || true' }
    }
}
