# SpotiShay Helm Chart (DEV / QA / PROD)

המסמך הזה מתאר איך לפרוס את אפליקציית **SpotiShay** (Frontend + Backend) באמצעות **Helm** על Kubernetes (Docker Desktop),
ב־3 סביבות: **dev**, **qa**, **prod**.

> ריפו: `spotishay-app`  
> מיקום ה־chart: `helm/spotishay`

---

## מה נפרס בקלאסטר?

- **Backend** (Flask) – `Deployment` + `Service` (ClusterIP)
- **Frontend** (Nginx serving static app) – `Deployment` + `Service` (ClusterIP)
- **Ingress** (Ingress-NGINX) – חשיפה ב־HTTP לפי host לכל סביבה
- **Backend alias service** בשם `backend` – כדי שה־Frontend (Nginx upstream) יוכל להפנות ל־`backend` בלי לשבור DNS
- **Secret** לכל סביבה: `mongodb-credentials` עם משתנה `MONGO_URI`

---

## דרישות מקדימות

1. Kubernetes (Docker Desktop) פעיל
2. Ingress-NGINX מותקן
3. MongoDB מותקן (בריפו התשתיות אצלך, namespace `database`)
4. images קיימים ב־Docker Hub (או registry אחר):
   - `shayca6/spotishay-backend:<tag>`
   - `shayca6/spotishay-frontend:<tag>`

---

## Namespace לכל סביבה

ודא שיש namespaces:

```bash
kubectl create namespace dev  --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace qa   --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace prod --dry-run=client -o yaml | kubectl apply -f -
```

---

## Secret: MongoDB credentials (לכל סביבה)

ה־Backend משתמש ב־`MONGO_URI` מתוך Secret בשם `mongodb-credentials`.

דוגמה (DEV) – עדכן לפי הערכים שלך אם השתנו:

```bash
kubectl -n dev delete secret mongodb-credentials 2>/dev/null || true
kubectl -n dev create secret generic mongodb-credentials   --from-literal=MONGO_URI="mongodb://spotiuser:spotipass123@mongodb.database.svc.cluster.local:27017/spotishay?authSource=spotishaydb"   --dry-run=client -o yaml | kubectl apply -f -
```

אותו דבר ל־QA/PROD (רק לשנות namespace ל־`qa` / `prod`).

> הערה: במהלך הדיבוג גילינו שהאפליקציה עובדת מול DB בשם `spotishay`.
> לכן ה־URI מצביע ל־`/spotishay`.  
> אם בקוד שלך זה משתנה בעתיד – עדכן את ה־URI בהתאם.

---

## Ingress Hosts (גישה דרך דפדפן)

ב־values של כל סביבה יש host שונה. דוגמה מומלצת:

- DEV: `app-dev.local`
- QA:  `app-qa.local`
- PROD:`app-prod.local`

הוספה ל־hosts (Windows):  
`C:\Windows\System32\drivers\etc\hosts`

```text
127.0.0.1 app-dev.local
127.0.0.1 app-qa.local
127.0.0.1 app-prod.local
```

---

## התקנה / שדרוג עם Helm

### DEV

```bash
helm upgrade --install spotishay-dev helm/spotishay -n dev -f helm/spotishay/values-dev.yaml
```

### QA

```bash
helm upgrade --install spotishay-qa helm/spotishay -n qa -f helm/spotishay/values-qa.yaml
```

### PROD

```bash
helm upgrade --install spotishay-prod helm/spotishay -n prod -f helm/spotishay/values-prod.yaml
```

---

## בדיקות מהירות

### סטטוס pods

```bash
kubectl get pods -n dev
kubectl get pods -n qa
kubectl get pods -n prod
```

### Ingress

```bash
kubectl get ingress -n dev
kubectl get ingress -n qa
kubectl get ingress -n prod
```

### Services (כולל alias בשם backend)

```bash
kubectl get svc -n dev
kubectl get svc -n qa
kubectl get svc -n prod
```

צריך לראות Service בשם `backend` בכל סביבה.

---

## נקודות דיבוג חשובות (מה שלמדנו בדרך)

### 1) Pod Running אבל 0/1 Ready
בדרך כלל זה readinessProbe לא נכון.  
ב־Backend ה־health endpoint הוא `/healthz`, אז readinessProbe חייב להיות `/healthz` (ולא `/health`).

### 2) Frontend CrashLoop – upstream "backend"
אם ה־Frontend קורס עם:
`host not found in upstream "backend"`
זה אומר שחסר Service בשם `backend`.  
הפתרון: `backend-alias-service.yaml` בתוך ה־chart.

---

## הסרה

```bash
helm uninstall spotishay-dev  -n dev
helm uninstall spotishay-qa   -n qa
helm uninstall spotishay-prod -n prod
```

(לא מוחק namespaces ו-secrets אוטומטית)

---

## מבנה תיקיות מומלץ בריפו

```text
spotishay-app/
  helm/
    spotishay/
      Chart.yaml
      values.yaml
      values-dev.yaml
      values-qa.yaml
      values-prod.yaml
      templates/
        backend-deployment.yaml
        backend-service.yaml
        backend-alias-service.yaml
        frontend-deployment.yaml
        frontend-service.yaml
        ingress.yaml
  backend/
  frontend/
```

---

## Next Steps (לפי הסדר שסגרנו)

1) ✅ Commit + Push של כל ה־Helm (כולל values לכל סביבה)  
2) ✅ ArgoCD GitOps לפריסה מה־Git (repo: `spotishay-gitops`)  
3) ✅ Monitoring (Prometheus/Grafana) אחרי יציבות פריסה  
4) ✅ CI עם Jenkins שמייצר tags ומעדכן GitOps

