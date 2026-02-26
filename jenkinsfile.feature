pipeline {
  agent {
    kubernetes {
      label "spotishay-feature-${env.BUILD_NUMBER}"
      defaultContainer 'jnlp'
      yaml """
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: docker
    image: docker:27.3.1
    command: ["sh","-c","cat"]
    tty: true
    volumeMounts:
    - name: dockersock
      mountPath: /var/run/docker.sock
  - name: helm
    image: alpine/helm:3.15.4
    command: ["sh","-c","cat"]
    tty: true
  - name: python
    image: python:3.12-slim
    command: ["sh","-c","cat"]
    tty: true
  volumes:
  - name: dockersock
    hostPath:
      path: /var/run/docker.sock
"""
    }
  }

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  environment {
    DOCKERHUB_USER = "shayca6"
    BACKEND_IMAGE  = "shayca6/spotishay-backend"
    FRONTEND_IMAGE = "shayca6/spotishay-frontend"
    CHART_DIR      = "helm/spotishay"
    EMAIL_TO       = "shayca6@gmail.com"     // <-- רק פה לשנות מייל
    DISCORD_WEBHOOK = credentials('discord-webhook')
  }

  stages {
    stage("Checkout") {
      steps { checkout scm }
    }

    stage("Build images (no push)") {
      steps {
        container('docker') {
          sh """
            set -e
            docker version
            docker build -t ${BACKEND_IMAGE}:ci-${GIT_COMMIT} -f backend/Dockerfile backend
            docker build -t ${FRONTEND_IMAGE}:ci-${GIT_COMMIT} -f frontend/Dockerfile frontend
          """
        }
      }
    }

    stage("Unit tests (pytest)") {
      steps {
        container('python') {
          sh """
            set -e
            python --version
            pip install -r backend/requirements.txt
            pip install pytest
            pytest -q
          """
        }
      }
    }

    stage("Helm lint + template") {
      steps {
        container('helm') {
          sh """
            set -e
            helm version
            helm lint ${CHART_DIR}
            helm template spotishay ${CHART_DIR} > /tmp/rendered.yaml
            wc -l /tmp/rendered.yaml
          """
        }
      }
    }
  }

  post {
    failure {
      script {
        sh """
          curl -s -X POST -H 'Content-Type: application/json' \\
          -d '{"content":"❌ Jenkins FEATURE build failed: *${JOB_NAME}* #${BUILD_NUMBER}\\nBranch: ${BRANCH_NAME}\\nCommit: ${GIT_COMMIT}\\n${BUILD_URL}"}' \\
          ${DISCORD_WEBHOOK} || true
        """
      }
      mail to: "${EMAIL_TO}",
           subject: "❌ FEATURE CI failed: ${JOB_NAME} #${BUILD_NUMBER}",
           body: "Build failed\\nJob: ${JOB_NAME}\\nBranch: ${BRANCH_NAME}\\nURL: ${BUILD_URL}\\n"
    }

    fixed {
      script {
        sh """
          curl -s -X POST -H 'Content-Type: application/json' \\
          -d '{"content":"✅ Jenkins FEATURE build fixed: *${JOB_NAME}* #${BUILD_NUMBER}\\nBranch: ${BRANCH_NAME}\\n${BUILD_URL}"}' \\
          ${DISCORD_WEBHOOK} || true
        """
      }
      mail to: "${EMAIL_TO}",
           subject: "✅ FEATURE CI fixed: ${JOB_NAME} #${BUILD_NUMBER}",
           body: "Build is back to green\\nJob: ${JOB_NAME}\\nBranch: ${BRANCH_NAME}\\nURL: ${BUILD_URL}\\n"
    }
  }
}
