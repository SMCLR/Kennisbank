---
id: auto-sec-sops-age-git-secrets-versleutelen
title: Configuratiebestanden veilig versleuteld in Git opslaan met SOPS en age
category: automatisering
subcategory: Secrets Management
description: Configuratiebestanden in YAML, JSON of ENV selectief versleutelen met Mozilla SOPS en age zodat ze veilig in Git beheerd kunnen worden.
kind: procedure
platform: Linux / macOS / Windows (CLI)
difficulty: gemiddeld
tech: [SOPS, age, Git, YAML]
tags: [SOPS, age, secrets, Git, versleuteling, YAML, DevSecOps, GitOps, configuratiebeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [secrets-uit-scripts-houden-keuzehulp, ansible-vault-geheimen-beheren, git-geheim-gecommit-verhelpen-historie-opschonen, auto-sec-external-secrets-operator-k8s]
status: practice
errorcodes: []
source: SOPS Documentatie | https://getsops.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In GitOps- en IaC-repositories wil je configuratiebestanden onder versiebeheer houden zonder wachtwoorden of API-sleutels in leesbare tekst te committen. SOPS (Secrets OPerationS) versleutelt alleen de waarden in YAML-, JSON-, INI- of `.env`-bestanden terwijl de sleutelnamen leesbaar blijven. In combinatie met `age` heb je moderne, lichtgewicht public-key encryptie zonder het complexe sleutelbeheer van GPG.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `age-keygen` | Genereert een public/private sleutelpaar voor `age` | Lokale ontwikkelaarsleutel of CI/CD-decryptiesleutel |
| `.sops.yaml` | Definieert versleutelingsregels per bestandspatroon | Automatisch juiste ontvangers en velden kiezen |
| `encrypted_regex` | Beperkt encryptie tot specifieke sleutelnamen | Alleen `data`, `stringData` of `password` versleutelen |
| `sops -e -i` | Versleutelt een bestand direct ter plaatse | Geheimen veilig klaarmaken vóór `git commit` |
| `sops -d` | Ontsleutelt naar stdout zonder leesbaar bestand achter te laten | Pipen naar `kubectl apply -f -` of deploy-scripts |
| `SOPS_AGE_KEY_FILE` | Omgevingsvariabele naar het private sleutelbestand | Decryptie in CI/CD-runners of niet-standaard paden |

## Stappenplan en voorbeeldscript

Genereer eerst een `age`-sleutelpaar en sla de private sleutel buiten de Git-repository op met strikte bestandsrechten. Deel uitsluitend de publieke sleutel (`age1...`) in `.sops.yaml`.

```bash change
mkdir -p ~/.config/sops/age
chmod 700 ~/.config/sops/age
age-keygen -o ~/.config/sops/age/keys.txt
chmod 600 ~/.config/sops/age/keys.txt

# Publieke sleutel uitlezen voor opname in .sops.yaml
grep '^# public key:' ~/.config/sops/age/keys.txt
```

Plaats een `.sops.yaml`-bestand in de root van de Git-repository. Zo past SOPS automatisch de juiste publieke sleutels en veldfilters toe op elk secret-bestand.

```yaml
creation_rules:
  - path_regex: ^environments/prod/.*\.enc\.ya?ml$
    encrypted_regex: ^(data|stringData|password|api_key|token)$
    age: >-
      age1<PUBKEY_BEHEERDER_PLACEHOLDER>,
      age1<PUBKEY_CI_RUNNER_PLACEHOLDER>
```

Versleutel het configuratiebestand en gebruik `sops -d` tijdens deployment zodat er geen onversleutelde kopie op schijf blijft staan.

```bash change
export SOPS_AGE_KEY_FILE="$HOME/.config/sops/age/keys.txt"

# Bestand versleutelen op basis van .sops.yaml
sops --encrypt --in-place environments/prod/app-secrets.enc.yaml

# Veilig ontsleutelen in geheugen en doorgeven aan een deploy-commando
sops --decrypt environments/prod/app-secrets.enc.yaml | kubectl apply -f -
```

## Voorbeeld

```text output
# public key: age1examplepubkey0000000000000000000000000000000000000000000000
apiVersion: v1
kind: Secret
metadata:
    name: web-app-secrets
stringData:
    api_key: ENC[AES256_GCM,data:k9xM2pQ=,iv:AbCdEf==,tag:123456==,type:str]
    password: ENC[AES256_GCM,data:v7Lm8nR=,iv:GhIjKl==,tag:789012==,type:str]
sops:
    age:
        - recipient: age1examplepubkey0000000000000000000000000000000000000000000000
    lastmodified: "2026-12-09T10:15:00Z"
    version: 3.9.0
```

## Veelvoorkomende fouten

- **Private sleutel per ongeluk committen**: Sla `keys.txt` nooit op in de repository. Voeg `*.agekey` en `keys.txt` toe aan `.gitignore` en bewaar de CI-sleutel uitsluitend in de secrets-store van het CI/CD-platform.
- **Onversleutelde wijzigingen committen**: Bewerk versleutelde bestanden direct met `sops environments/prod/app-secrets.enc.yaml` in plaats van eerst naar een los `.yaml`-bestand te ontsleutelen, en gebruik een pre-commit hook om `ENC[AES256_GCM` te verifiëren.
- **Verkeerde sleutelnaam in `encrypted_regex`**: Als een nieuw secret-veld niet overeenkomt met de regex, blijft het in platte tekst staan. Controleer na encryptie altijd het resultaat met `git diff`.
- **Nieuwe teamleden vergeten bij sleutelbeheer**: Na het toevoegen van een extra `age`-ontvanger in `.sops.yaml` moet je bestaande bestanden bijwerken met `sops updatekeys <bestand>`.

## Controle achteraf

Verifieer dat de waarden daadwerkelijk versleuteld zijn, dat de MAC-handtekening geldig is en dat decryptie zonder foutmelding werkt.

```bash safe
# Controleren of alle gevoelige waarden met ENC[ beginnen
grep -E 'password|api_key|token' environments/prod/app-secrets.enc.yaml

# Testen of decryptie en MAC-validatie slagen zonder uitvoer op scherm te tonen
sops --decrypt environments/prod/app-secrets.enc.yaml > /dev/null && echo "SOPS decryptie geslaagd"
```

---
id: auto-sec-vault-approle-oidc-login
title: Machines en pipelines authenticeren bij HashiCorp Vault met AppRole en JWT/OIDC
category: automatisering
subcategory: Secrets Management
description: Non-interactieve workloads en CI/CD-pipelines veilig laten inloggen bij HashiCorp Vault via AppRole en kortlevende OIDC/JWT-tokens.
kind: procedure
platform: Linux / HashiCorp Vault
difficulty: gevorderd
tech: [HashiCorp Vault, AppRole, OIDC, JWT, CI/CD]
tags: [Vault, AppRole, OIDC, JWT, secrets, authenticatie, CI/CD, GitHub Actions, DevSecOps]
wp: [P2-K1-W2, B1-K2-W2]
related: [github-actions-oidc-workload-authenticatie, secrets-uit-scripts-houden-keuzehulp, auto-sec-external-secrets-operator-k8s, auto-sec-ssh-ca-kortlevende-certificaten]
status: practice
errorcodes: []
source: HashiCorp Vault Documentation | https://developer.hashicorp.com/vault/docs/auth | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische root- of long-lived Vault-tokens in scripts en pipelines vormen een groot beveiligingsrisico. Met HashiCorp Vault AppRole (voor servers en Ansible-nodes) en JWT/OIDC (voor CI/CD-platformen zoals GitHub Actions en GitLab CI) ontvangen workloads uitsluitend kortlevende, tot een specifieke policy beperkte tokens.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `auth/approle` | Machine-authenticatie met `role_id` en `secret_id` | On-premises servers, cronjobs, Ansible-controllers |
| `secret_id_ttl` | Beperkt de levensduur van een AppRole SecretID | Periodieke rotatie afdwingen |
| `auth/jwt` | Valideert ondertekende OIDC/JWT-tokens van een IdP | Secretless inloggen vanuit GitHub Actions of GitLab CI |
| `bound_claims` | Dwingt specifieke JWT-claims af (zoals repo en branch) | Voorkomen dat feature-branches productie-secrets lezen |
| `token_ttl` / `token_max_ttl` | Stelt geldigheidsduur van het uitgegeven Vault-token in | Beperken van impact bij onderschepping |
| `vault policy write` | Koppelt least-privilege paden aan een rol | Alleen `read` toestaan op `secret/data/app/*` |

## Stappenplan en voorbeeldscript

Maak eerst een minimale policy aan en schakel zowel AppRole als JWT-authenticatie in. Koppel bij JWT altijd strikte `bound_claims` zodat alleen de juiste repository en branch toegang krijgen.

```bash change
# 1. Policy met minimale rechten aanmaken
vault policy write ci-app-read - <<'EOF'
path "secret/data/prod/webapp" {
  capabilities = ["read"]
}
EOF

# 2. AppRole inschakelen en rol configureren
vault auth enable approle
vault write auth/approle/role/ci-deployer \
  token_policies="ci-app-read" \
  token_ttl="15m" \
  token_max_ttl="1h" \
  secret_id_ttl="24h" \
  secret_id_num_uses=5

# RoleID (niet-geheim) en SecretID (geheim) opvragen voor distributie
vault read -field=role_id auth/approle/role/ci-deployer/role-id
vault write -f -field=secret_id auth/approle/role/ci-deployer/secret-id

# 3. JWT/OIDC-authenticatie voor GitHub Actions configureren
vault auth enable jwt
vault write auth/jwt/config \
  oidc_discovery_url="https://token.actions.githubusercontent.com" \
  bound_issuer="https://token.actions.githubusercontent.com"

vault write auth/jwt/role/github-webapp-prod \
  role_type="jwt" \
  user_claim="actor" \
  bound_audiences="https://github.com/voorbeeld-org" \
  bound_claims_type="glob" \
  bound_claims='{"repository":"voorbeeld-org/webapp","ref":"refs/heads/main"}' \
  token_policies="ci-app-read" \
  token_ttl="10m"
```

Laat een server of script vervolgens inloggen met AppRole via omgevingsvariabelen en haal het gewenste secret op zonder het token naar schijf te schrijven.

```bash safe
export VAULT_ADDR="https://vault.intern.voorbeeld.nl:8200"

VAULT_TOKEN=$(vault write -field=token auth/approle/login \
  role_id="$VAULT_ROLE_ID" \
  secret_id="$VAULT_SECRET_ID")
export VAULT_TOKEN

vault kv get -field=db_password secret/prod/webapp > /dev/null
echo "Authenticatie en secret-opvraging geslaagd"
```

## Voorbeeld

```text output
Success! Uploaded policy: ci-app-read
Success! Enabled approle auth method at: approle/
Success! Data written to: auth/approle/role/ci-deployer
Success! Enabled jwt auth method at: jwt/
Success! Data written to: auth/jwt/role/github-webapp-prod
Authenticatie en secret-opvraging geslaagd
```

## Veelvoorkomende fouten

- **KV v1 en KV v2 paden verwisselen**: Bij KV v2 vereist de policy het pad `secret/data/prod/webapp`, terwijl `vault kv get` het kortere pad `secret/prod/webapp` gebruikt. Een verkeerd policy-pad leidt tot `403 permission denied`.
- **Ontbrekende `bound_claims` bij JWT**: Zonder `repository`- en `ref`-beperking kan elke workflow in de organisatie of een pull request een productietoken aanvragen.
- **`SecretID` hergebruiken boven `secret_id_num_uses`**: Wanneer een SecretID maar 5 keer gebruikt mag worden en niet tijdig wordt geroteerd, faalt de login met `invalid secret id`.
- **`VAULT_TOKEN` loggen in CI-uitvoer**: Gebruik geen `set -x` rondom `vault write auth/.../login`, anders verschijnt het uitgegeven token in de build-logs.

## Controle achteraf

Controleer de eigenschappen, policies en resterende TTL van het verkregen token en herroep het token direct na afloop van het script.

```bash safe
vault token lookup
vault token revoke -self
```

---
id: auto-sec-external-secrets-operator-k8s
title: Secrets synchroniseren naar Kubernetes met External Secrets Operator
category: automatisering
subcategory: Secrets Management
description: Geheimen automatisch vanuit Azure Key Vault, AWS Secrets Manager of HashiCorp Vault synchroniseren naar native Kubernetes Secrets met ESO.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, External Secrets Operator, Helm, Azure Key Vault, HashiCorp Vault]
tags: [Kubernetes, ESO, External Secrets Operator, Key Vault, Vault, Secrets, GitOps, Helm]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-sec-vault-approle-oidc-login, auto-sec-sops-age-git-secrets-versleutelen, secrets-uit-scripts-houden-keuzehulp, auto-sec-key-rotation-azure-keyvault-event]
status: practice
errorcodes: []
source: External Secrets Operator Documentation | https://external-secrets.io/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes-manifests in Git mogen geen base64-gecodeerde wachtwoorden bevatten, want base64 is geen versleuteling. Met de External Secrets Operator (ESO) haalt het cluster geheimen automatisch op uit een centrale kluis zoals Azure Key Vault, AWS Secrets Manager of HashiCorp Vault, en houdt het bijbehorende Kubernetes `Secret` actueel bij rotaties.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `SecretStore` | Namespace-gebonden verbinding met een externe kluis | Team-specifieke kluis zonder clusterbrede toegang |
| `ClusterSecretStore` | Clusterbrede kluisverbinding voor meerdere namespaces | Centrale Azure Key Vault of Vault-instantie |
| `ExternalSecret` | Declaratief manifest dat externe keys mapt naar een K8s Secret | Veilig in Git opslaan als onderdeel van GitOps |
| `refreshInterval` | Synchronisatie-interval (bijv. `1h` of `15m`) | Automatisch oppikken van geroteerde geheimen |
| `creationPolicy: Owner` | ESO maakt en beheert de levenscyclus van het K8s Secret | Voorkomt verweesde secrets na verwijdering |
| Workload Identity / IRSA | Koppelt K8s ServiceAccount aan cloud-identiteit | Secretless authenticatie zonder opgeslagen client-secrets |

## Stappenplan en voorbeeldscript

Installeer de External Secrets Operator in een aparte namespace met Helm.

```bash change
helm repo add external-secrets https://charts.external-secrets.io
helm repo update

helm upgrade --install external-secrets external-secrets/external-secrets \
  --namespace external-secrets \
  --create-namespace \
  --set installCRDs=true
```

Definieer een `ClusterSecretStore` (hier met Azure Key Vault en Workload Identity) en een `ExternalSecret` dat twee waarden synchroniseert naar het Kubernetes-secret `webapp-db-credentials`.

```yaml
apiVersion: external-secrets.io/v1beta1
kind: ClusterSecretStore
metadata:
  name: azure-keyvault-prod
spec:
  provider:
    azurekv:
      authType: WorkloadIdentity
      vaultUrl: "https://kv-prod-voorbeeld.vault.azure.net"
      serviceAccountRef:
        name: eso-keyvault-sa
        namespace: external-secrets
```

```yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: webapp-db-sync
  namespace: productie
spec:
  refreshInterval: 30m
  secretStoreRef:
    name: azure-keyvault-prod
    kind: ClusterSecretStore
  target:
    name: webapp-db-credentials
    creationPolicy: Owner
  data:
    - secretKey: DB_USER
      remoteRef:
        key: webapp-db-user
    - secretKey: DB_PASSWORD
      remoteRef:
        key: webapp-db-password
```

Pas de manifests toe op het cluster met `kubectl`.

```bash change
kubectl apply -f clustersecretstore-azurekv.yaml
kubectl apply -f externalsecret-webapp.yaml
```

## Voorbeeld

```text output
NAMESPACE   NAME             STORE                 REFRESH INTERVAL   STATUS         READY
productie   webapp-db-sync   azure-keyvault-prod   30m                SecretSynced   True
```

## Veelvoorkomende fouten

- **Status `SecretSyncedError` door ontbrekende RBAC-rechten**: De gekoppelde Managed Identity of Vault-rol heeft vaak wel toegang tot de kluis, maar mist de rol `Key Vault Secrets User` (of `Get`-rechten). Controleer de exacte melding met `kubectl describe externalsecret`.
- **Pods herladen het geheim niet na rotatie**: ESO werkt het Kubernetes `Secret` bij, maar pods die het secret als omgevingsvariabele (`envFrom`) lezen zien de nieuwe waarde pas na een herstart. Gebruik gemounte volumes of een reloader-controller zoals Stakater Reloader.
- **API-rate limits door te kort `refreshInterval`**: Een interval van `10s` over honderden secrets veroorzaakt throttling bij Azure Key Vault of AWS Secrets Manager. Kies doorgaans `15m` tot `1h`.
- **Verkeerde CRD-versie**: Oudere ESO-installaties ondersteunen `v1beta1` mogelijk niet; controleer ondersteunde versies met `kubectl api-resources | grep external-secrets`.

## Controle achteraf

Controleer of de `ClusterSecretStore` en het `ExternalSecret` de status `Valid` en `SecretSynced` tonen en of het doel-Secret de verwachte sleutels bevat (zonder de waarden af te drukken).

```bash safe
kubectl get clustersecretstore azure-keyvault-prod
kubectl get externalsecret -n productie webapp-db-sync
kubectl get secret -n productie webapp-db-credentials -o jsonpath='{.data}' | jq 'keys'
```

---
id: auto-sec-acme-dns01-wildcard-certificaten
title: Wildcard TLS-certificaten automatisch vernieuwen met ACME DNS-01
category: automatisering
subcategory: PKI en certificaten
description: Wildcard TLS-certificaten voor interne en externe diensten volledig automatisch aanvragen en vernieuwen via ACME DNS-01 met acme.sh of Certbot.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [ACME, Let's Encrypt, acme.sh, Certbot, DNS]
tags: [TLS, PKI, ACME, DNS-01, wildcard, certificaten, acme.sh, Certbot, Let's Encrypt]
wp: [B1-K2-W2, P2-K1-W2]
related: [auto-sec-ssh-ca-kortlevende-certificaten, auto-sec-key-rotation-azure-keyvault-event, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: acme.sh Documentatie | https://github.com/acmesh-official/acme.sh/wiki | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor wildcard-certificaten (`*.voorbeeld.nl`) en voor interne servers die niet bereikbaar zijn vanaf internet werkt de standaard ACME HTTP-01 challenge niet. Met de DNS-01 challenge bewijst een ACME-client domeineigendom door automatisch een tijdelijk `_acme-challenge` TXT-record via de DNS-API aan te maken, waarna vernieuwing en service-reload volledig onbeheerd verlopen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `DNS-01` challenge | Domeinvalidatie via tijdelijk `_acme-challenge` TXT-record | Wildcard-certificaten en interne netwerken |
| `--server letsencrypt` | Kiest Let's Encrypt als ACME-CA in `acme.sh` | Standaard publiek vertrouwde TLS-certificaten |
| `--staging` / `--test` | Gebruikt de testomgeving van de CA | Scripts testen zonder productie rate-limits te raken |
| `--dns dns_cf` (of andere provider) | Activeert de juiste DNS-API-plugin | Automatisch TXT-records aanmaken en opruimen |
| `--install-cert` + `--reloadcmd` | Kopieert certificaat naar doellocatie en herlaadt daemon | Zonder downtime vernieuwen op Nginx of HAProxy |
| `--dnssleep` | Wachttijd in seconden voor DNS-propagatie | Voorkomen van validatiefouten bij trage DNS-zones |

## Stappenplan en voorbeeldscript

Maak bij je DNS-provider een scoped API-token aan dat uitsluitend `Zone:DNS:Edit` rechten heeft op de benodigde zone. Test de aanvraag altijd eerst tegen de staging-omgeving.

```bash change
# API-token met minimale DNS-rechten inlezen vanuit beveiligd bestand
export CF_Token="<DNS_API_TOKEN>"
export CF_Zone_ID="<DNS_ZONE_ID>"

# Stap 1: Testaanvraag tegen staging om rate-limits te voorkomen
~/.acme.sh/acme.sh --issue \
  --server letsencrypt_test \
  --dns dns_cf \
  -d voorbeeld.nl \
  -d '*.voorbeeld.nl'

# Stap 2: Productie-wildcardcertificaat aanvragen (ECDSA P-256)
~/.acme.sh/acme.sh --issue \
  --server letsencrypt \
  --keylength ec-256 \
  --dns dns_cf \
  -d voorbeeld.nl \
  -d '*.voorbeeld.nl'

# Stap 3: Certificaat installeren en herlaadcommando vastleggen voor toekomstige vernieuwingen
sudo mkdir -p /etc/nginx/ssl/voorbeeld.nl
~/.acme.sh/acme.sh --install-cert -d voorbeeld.nl --ecc \
  --key-file /etc/nginx/ssl/voorbeeld.nl/privkey.pem \
  --fullchain-file /etc/nginx/ssl/voorbeeld.nl/fullchain.pem \
  --reloadcmd "sudo systemctl reload nginx"
```

Gebruik je liever Certbot met de Cloudflare-plugin, dan ziet de equivalente aanvraag er als volgt uit:

```bash change
# Credentials-bestand met rechten 600: dns_cloudflare_api_token = <DNS_API_TOKEN>
sudo certbot certonly \
  --dns-cloudflare \
  --dns-cloudflare-credentials /etc/letsencrypt/cloudflare.ini \
  --dns-cloudflare-propagation-seconds 30 \
  -d voorbeeld.nl \
  -d '*.voorbeeld.nl'
```

## Voorbeeld

```text output
[Wed Dec  9 11:02:14 CET 2026] Adding txt value: XyZ987AbCdEf... for domain: _acme-challenge.voorbeeld.nl
[Wed Dec  9 11:02:35 CET 2026] Success
[Wed Dec  9 11:02:38 CET 2026] Cert success.
[Wed Dec  9 11:02:38 CET 2026] Installing key to: /etc/nginx/ssl/voorbeeld.nl/privkey.pem
[Wed Dec  9 11:02:38 CET 2026] Installing full chain to: /etc/nginx/ssl/voorbeeld.nl/fullchain.pem
[Wed Dec  9 11:02:39 CET 2026] Run reload cmd: sudo systemctl reload nginx
[Wed Dec  9 11:02:39 CET 2026] Reload success
```

## Veelvoorkomende fouten

- **Let's Encrypt rate-limit geraakt**: Meer dan 5 identieke aanvragen per week blokkeren nieuwe uitgifte. Test nieuwe DNS-integraties daarom altijd eerst met `--staging` of `--server letsencrypt_test`.
- **DNS-propagatie te traag**: Als de autoritatieve nameservers het TXT-record nog niet hebben gesynchroniseerd, faalt de validatie met `NXDOMAIN`. Verhoog `--dnssleep 60` of `--dns-cloudflare-propagation-seconds 60`.
- **Te ruime rechten op DNS API-token**: Een globaal account-API-key geeft toegang tot alle domeinen. Gebruik een scoped token per zone en geef het credentials-bestand rechten `0600`.
- **Bestanden rechtstreeks uit `~/.acme.sh/` gebruiken**: De interne mapstructuur van `acme.sh` kan wijzigen; gebruik altijd `--install-cert` om bestanden naar `/etc/ssl/` of `/etc/nginx/ssl/` te kopiëren.

## Controle achteraf

Controleer de vervaldatum, de Subject Alternative Names (SAN), de geplande cronjob en een dry-run van de vernieuwing.

```bash safe
openssl x509 -in /etc/nginx/ssl/voorbeeld.nl/fullchain.pem -noout -dates -ext subjectAltName
~/.acme.sh/acme.sh --list
crontab -l | grep acme.sh
```

---
id: auto-sec-trivy-grype-ci-vulnerability-scan
title: Container-images, filesystems en IaC scannen op CVE's met Trivy in CI/CD
category: automatisering
subcategory: CI/CD Security
description: Kwetsbaarheden in container-images, applicatie-afhankelijkheden en Infrastructure as Code automatisch detecteren en blokkeren met Trivy in CI/CD.
kind: procedure
platform: Linux / GitHub Actions
difficulty: gemiddeld
tech: [Trivy, Docker, GitHub Actions, SARIF, IaC]
tags: [Trivy, CVE, vulnerability scan, containers, IaC, CI/CD, GitHub Actions, DevSecOps, SARIF]
wp: [P2-K1-W2, P2-K2-W1]
related: [ci-cd-github-actions-basis, auto-sec-nuclei-owasp-zap-baseline-ci, script-injectie-en-geheimen-reviewchecklist]
status: practice
errorcodes: []
source: Aqua Security Trivy Documentation | https://trivy.dev/latest/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kwetsbare base-images, verouderde packages en onveilige Terraform- of Kubernetes-configuraties komen snel ongemerkt in productie als beveiligingscontroles handmatig plaatsvinden. Met Trivy scan je in één CI/CD-pipeline zowel container-images, dependency-bestanden als IaC-templates, en laat je de build automatisch falen op kritieke CVE's waarvoor een fix beschikbaar is.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `trivy image` | Scant OS-packages en taal-dependencies in container-images | Quality gate vóór `docker push` |
| `trivy fs` | Scant broncode, lockfiles en ingesloten secrets | Snelle controle op PR's |
| `trivy config` | Controleert Dockerfile, Terraform en Kubernetes YAML | Misconfiguraties (zoals `runAsRoot`) blokkeren |
| `--severity HIGH,CRITICAL` | Filtert uitvoer op ernstniveau | Ruis verminderen en focussen op hoog risico |
| `--ignore-unfixed` | Negeert CVE's waarvoor nog geen patch bestaat | Voorkomen dat builds permanent blokkeren |
| `--exit-code 1` | Laat de pipeline falen bij gevonden problemen | Harde security gate in CI/CD |

## Stappenplan en voorbeeldscript

Test de scan lokaal op een gebouwd container-image en op de IaC-map in de repository.

```bash safe
# Container-image scannen op HIGH en CRITICAL CVE's met beschikbare fix
trivy image \
  --severity HIGH,CRITICAL \
  --ignore-unfixed \
  --exit-code 1 \
  mijn-webapp:build-42

# Terraform- en Kubernetes-configuraties scannen op misconfiguraties
trivy config \
  --severity HIGH,CRITICAL \
  --exit-code 1 \
  ./infra
```

Integreer Trivy in GitHub Actions en upload het resultaat in SARIF-formaat naar GitHub Security (Code Scanning) zodat bevindingen direct zichtbaar zijn in pull requests.

```yaml
name: Security Scan met Trivy
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions:
  contents: read
  security-events: write

jobs:
  trivy-scan:
    runs-on: ubuntu-latest
    steps:
      - name: Repository uitchecken
        uses: actions/checkout@v4

      - name: Container-image bouwen
        run: docker build -t mijn-webapp:${{ github.sha }} .

      - name: Trivy image-scan uitvoeren (SARIF)
        uses: aquasecurity/trivy-action@0.28.0
        with:
          image-ref: mijn-webapp:${{ github.sha }}
          format: sarif
          output: trivy-results.sarif
          severity: CRITICAL,HIGH
          ignore-unfixed: true
          exit-code: '1'

      - name: SARIF-resultaten uploaden
        if: always()
        uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: trivy-results.sarif
```

## Voorbeeld

```text output
mijn-webapp:build-42 (alpine 3.20.3)
====================================
Total: 1 (HIGH: 0, CRITICAL: 1)

┌─────────┬────────────────┬──────────┬────────┬───────────────────┬───────────────┐
│ Library │ Vulnerability  │ Severity │ Status │ Installed Version │ Fixed Version │
├─────────┼────────────────┼──────────┼────────┼───────────────────┼───────────────┤
│ openssl │ CVE-2026-00001 │ CRITICAL │ fixed  │ 3.3.1-r0          │ 3.3.2-r0      │
└─────────┴────────────────┴──────────┴────────┴───────────────────┴───────────────┘
```

## Veelvoorkomende fouten

- **SARIF-upload wordt overgeslagen bij falende scan**: Als `exit-code: '1'` de Trivy-stap laat falen, draait de upload-stap alleen wanneer je `if: always()` op de `upload-sarif`-stap zet.
- **Onbeperkt negeren in `.trivyignore`**: Tijdelijke uitzonderingen in `.trivyignore` zonder einddatum blijven vaak jaren staan. Voeg altijd een vervaldatum toe (`exp:2027-02-01`) en een reden.
- **Trivy-database rate-limits bij veel runners**: Wanneer tientallen parallelle jobs tegelijk de kwetsbaarhedendatabase downloaden, kan de registry throttlen. Cache de Trivy-cachemap of gebruik een interne mirror.
- **Alleen bij push scannen en niet periodiek**: Een image dat vandaag schoon is kan morgen een nieuwe CVE hebben. Voeg een `schedule`-trigger (nachtelijke cron) toe aan de workflow.

## Controle achteraf

Controleer de exitcode van een lokale scan, de versie van de lokale kwetsbaarhedendatabase en of een tijdelijke uitzondering met vervaldatum correct wordt verwerkt.

```bash safe
trivy --version
trivy image --severity CRITICAL --exit-code 0 --format table mijn-webapp:build-42
```

---
id: auto-sec-nuclei-owasp-zap-baseline-ci
title: Geautomatiseerde DAST-beveiligingsscans draaien met OWASP ZAP Baseline in CI/CD
category: automatisering
subcategory: CI/CD Security
description: Webapplicaties op een acceptatieomgeving automatisch testen op ontbrekende security-headers, cookie-vlaggen en veelvoorkomende webkwetsbaarheden met OWASP ZAP Baseline.
kind: procedure
platform: Linux / Docker / GitHub Actions
difficulty: gemiddeld
tech: [OWASP ZAP, Docker, GitHub Actions, DAST]
tags: [OWASP ZAP, DAST, websecurity, CI/CD, Docker, GitHub Actions, baseline scan, DevSecOps]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-sec-trivy-grype-ci-vulnerability-scan, ci-cd-github-actions-basis, script-injectie-en-geheimen-reviewchecklist]
status: practice
errorcodes: []
source: OWASP ZAP Documentation | https://www.zaproxy.org/docs/docker/baseline-scan/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische code- en container-scans (SAST/SCA) zien niet hoe een webapplicatie zich tijdens runtime gedraagt, zoals ontbrekende `Content-Security-Policy` headers, onveilige cookies of blootgestelde debug-endpoints. Met de OWASP ZAP Baseline Scan voer je na elke deployment naar een test- of acceptatieomgeving een snelle, passieve DAST-scan uit zonder de applicatie te verstoren.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `zap-baseline.py` | Spidert de doel-URL en voert alleen passieve checks uit | Veilig voor acceptatieomgevingen (duurt meestal 1-3 minuten) |
| `-t <URL>` | Doel-URL van de gedeployde test- of acceptatieomgeving | Scannen direct na staging-deployment |
| `-c <rules.tsv>` | Configuratiebestand om regels op `IGNORE`, `WARN` of `FAIL` te zetten | False positives beheersen en kritieke regels afdwingen |
| `-r` / `-J` | Genereert HTML- en JSON-rapportages | Archiveren als CI-artifact of doorsturen naar dashboard |
| `-j` | Schakelt de Ajax Spider in naast de standaard spider | Single-Page Applications (React, Angular, Vue) |
| Exitcodes `0`, `1`, `2`, `3` | `0`=OK, `1`=FAIL, `2`=WARN, `3`=fout in uitvoering | Bepalen of de pipeline moet blokkeren |

## Stappenplan en voorbeeldscript

Maak eerst een regelbestand `zap-rules.tsv` aan om per ZAP-regel vast te leggen welke bevindingen de pipeline mogen laten falen (`FAIL`), waarschuwen (`WARN`) of negeren (`IGNORE`).

```text
# Regel-ID	Actie	Beschrijving
10021	WARN	X-Content-Type-Options Header Missing
10035	FAIL	Strict-Transport-Security Header Not Set
10038	WARN	Content Security Policy (CSP) Header Not Set
10054	FAIL	Cookie without SameSite Attribute
10096	IGNORE	Timestamp Disclosure - Unix
```

Voer de baseline-scan lokaal of op een build-agent uit via de officiële Docker-image.

```bash safe
mkdir -p ./zap-reports

docker run --rm \
  -v "$(pwd)/zap-reports:/zap/wrk:rw" \
  -v "$(pwd)/zap-rules.tsv:/zap/wrk/zap-rules.tsv:ro" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py \
  -t https://acceptatie.voorbeeld.nl \
  -c zap-rules.tsv \
  -r zap-report.html \
  -J zap-report.json
```

Neem de scan op in GitHub Actions direct na de deployment naar acceptatie en sla het HTML-rapport op als artifact.

```yaml
name: DAST Baseline Scan
on:
  workflow_dispatch:
    inputs:
      target_url:
        description: URL van de acceptatieomgeving
        required: true
        default: https://acceptatie.voorbeeld.nl

jobs:
  zap-baseline:
    runs-on: ubuntu-latest
    steps:
      - name: Repository uitchecken
        uses: actions/checkout@v4

      - name: OWASP ZAP Baseline uitvoeren
        uses: zaproxy/action-baseline@v0.12.0
        with:
          target: ${{ inputs.target_url }}
          rules_file_name: zap-rules.tsv
          allow_issue_writing: false

      - name: ZAP-rapport bewaren
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: zap-baseline-report
          path: report_html.html
```

## Voorbeeld

```text output
Total of 28 URLs
PASS: Vulnerable JS Library [10003]
PASS: Cookie No HttpOnly Flag [10010]
WARN-NEW: Content Security Policy (CSP) Header Not Set [10038] x 4
FAIL-NEW: Strict-Transport-Security Header Not Set [10035] x 1
FAIL-NEW: 1	FAIL-INPROG: 0	WARN-NEW: 1	WARN-INPROG: 0	INFO: 0	IGNORE: 1	PASS: 58
```

## Veelvoorkomende fouten

- **Scannen zonder toestemming of op productie**: Draai DAST-scans uitsluitend op eigen test- of acceptatieomgevingen. Zelfs een passieve spider verhoogt het verkeer en triggert WAF-regels op productie.
- **Exitcode 2 laat de pipeline onverwacht falen**: Standaard geeft `zap-baseline.py` exitcode `2` terug bij waarschuwingen (`WARN`). Gebruik de vlag `-I` als waarschuwingen niet mogen blokkeren en alleen `FAIL`-regels de build mogen stoppen.
- **Container kan rapport niet wegschrijven**: De ZAP-container draait als gebruiker `zap` (UID 1000). Zorg dat de gemounte map `./zap-reports` schrijfbaar is voor deze UID.
- **SPA-routes worden niet gevonden**: Zonder de vlag `-j` (Ajax Spider) ziet ZAP bij JavaScript-applicaties vaak alleen `index.html`. Schakel `-j` in voor moderne frontends.

## Controle achteraf

Controleer of het JSON-rapport geldig is aangemaakt en vat de gevonden risico's per categorie samen met `jq`.

```bash safe
jq '.site[0].alerts | map({name: .name, risk: .riskdesc, count: .count})' ./zap-reports/zap-report.json
```

---
id: auto-sec-lynis-openscap-compliance-audit
title: Periodieke Linux hardening- en compliance-audits automatiseren met Lynis en OpenSCAP
category: automatisering
subcategory: Security-automatisering
description: Linux-servers automatisch en periodiek controleren op hardening-afwijkingen en CIS-compliance met Lynis, OpenSCAP en systemd-timers.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Lynis, OpenSCAP, CIS Benchmarks, systemd, Bash]
tags: [Lynis, OpenSCAP, hardening, compliance, CIS, Linux, audit, systemd, DevSecOps]
wp: [B1-K2-W2, B1-K3-W2]
related: [auto-sec-trivy-grype-ci-vulnerability-scan, auto-sec-soar-incident-enrichment-script, auto-sec-ssh-ca-kortlevende-certificaten]
status: practice
errorcodes: []
source: CISOfy Lynis & OpenSCAP Documentation | https://cisofy.com/documentation/lynis/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Eenmalige server-hardening bij oplevering verwatert door pakketupdates, tijdelijke debugging-aanpassingen en configuratiedrift. Door Lynis (snelle systeem- en configuratie-audit) en OpenSCAP (formele CIS/STIG-compliance-evaluatie) automatisch via een `systemd`-timer te draaien, signaleer je configuratiedrift direct en verzamel je aantoonbare auditrapporten.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `lynis audit system --cronjob` | Voert een niet-interactieve hardening-audit uit | Geautomatiseerde wekelijkse controle zonder kleurcodes |
| `/var/log/lynis-report.dat` | Gestructureerd sleutel-waarderapport van Lynis | `hardening_index` en waarschuwingen uitlezen in scripts |
| `oscap xccdf eval` | Evalueert een systeem tegen een SCAP/CIS-profiel | Formele compliance-controle met HTML-rapport |
| `--profile` | Selecteert het gewenste benchmark-profiel (bijv. CIS Level 1) | Afstemmen op servertype zonder werkstationregels |
| `--results` / `--report` | Slaat ruwe ARF/XML-resultaten en leesbaar HTML-rapport op | Archivering voor auditors of centrale verzameling |
| `systemd.timer` | Plant de periodieke uitvoering met logging via `journald` | Betrouwbaarder alternatief voor traditionele cronjobs |

## Stappenplan en voorbeeldscript

Maak een auditscript aan dat zowel Lynis als OpenSCAP uitvoert, rapporten met datumstempel opslaat en een niet-nul exitcode geeft als de Lynis hardening-index onder de drempelwaarde zakt.

```bash change
sudo tee /usr/local/sbin/run-security-audit.sh > /dev/null <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

AUDIT_DIR="/var/log/security-audits"
DATUM="$(date +%Y%m%d)"
MIN_SCORE=75
mkdir -p "$AUDIT_DIR"
chmod 750 "$AUDIT_DIR"

# 1. Lynis niet-interactieve audit draaien
lynis audit system --cronjob --quiet --report-file "${AUDIT_DIR}/lynis-${DATUM}.dat"

SCORE=$(awk -F= '/^hardening_index=/{print $2}' "${AUDIT_DIR}/lynis-${DATUM}.dat")
WARNINGS=$(grep -c '^warning\[\]=' "${AUDIT_DIR}/lynis-${DATUM}.dat" || true)
echo "Lynis hardening_index=${SCORE}, warnings=${WARNINGS}"

# 2. OpenSCAP CIS Level 1 evaluatie (Ubuntu/RHEL pad kan per distro verschillen)
DS_FILE="/usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml"
if [[ -f "$DS_FILE" ]]; then
  # oscap geeft exitcode 2 terug bij niet-geslaagde regels; vang dit gecontroleerd op
  oscap xccdf eval \
    --profile xccdf_org.ssgproject.content_profile_cis_server_l1 \
    --results "${AUDIT_DIR}/oscap-${DATUM}.xml" \
    --report "${AUDIT_DIR}/oscap-${DATUM}.html" \
    "$DS_FILE" || rc=$?
  echo "OpenSCAP afgerond met statuscode ${rc:-0}"
fi

if [[ "${SCORE:-0}" -lt "$MIN_SCORE" ]]; then
  echo "WAARSCHUWING: Lynis score (${SCORE}) onder drempelwaarde (${MIN_SCORE})" >&2
  exit 1
fi
EOF
sudo chmod 750 /usr/local/sbin/run-security-audit.sh
```

Plan het script wekelijks in met een `systemd`-service en timer.

```ini
# /etc/systemd/system/security-audit.service
[Unit]
Description=Periodieke Lynis en OpenSCAP security-audit

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/run-security-audit.sh
```

```ini
# /etc/systemd/system/security-audit.timer
[Unit]
Description=Wekelijkse uitvoering van security-audit

[Timer]
OnCalendar=Sun 03:00
RandomizedDelaySec=1800
Persistent=true

[Install]
WantedBy=timers.target
```

Activeer de timer via `systemctl`.

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now security-audit.timer
```

## Voorbeeld

```text output
Lynis hardening_index=81, warnings=0
OpenSCAP afgerond met statuscode 2
-rw-r----- 1 root root  48210 Dec  9 03:14 /var/log/security-audits/lynis-20261209.dat
-rw-r----- 1 root root 612480 Dec  9 03:15 /var/log/security-audits/oscap-20261209.html
```

## Veelvoorkomende fouten

- **Exitcode 2 van `oscap` breekt het script af**: `oscap xccdf eval` retourneert `0` als alle regels slagen, `1` bij een uitvoeringsfout en `2` als ten minste één compliance-regel faalt. Met `set -e` stopt het script direct tenzij je de exitcode opvangt.
- **Verkeerde datastream-bestandsnaam**: Het pad naar `scap-security-guide` verschilt per distributie (bijv. `ssg-ubuntu2204-ds.xml` vs. `ssg-rhel9-ds.xml`). Controleer beschikbare profielen vooraf met `oscap info <bestand>`.
- **Automatische `--remediate` blind op productie draaien**: OpenSCAP kan instellingen automatisch aanpassen, maar dit kan SSH-toegang of applicaties verbreken. Voer eerst alleen `eval` uit en verwerk aanpassingen via Ansible.
- **Volle schijf door oude rapporten**: Configureer een retentiebeleid (bijv. met `find "$AUDIT_DIR" -mtime +90 -delete` of `logrotate`) om oude XML- en HTML-rapporten op te ruimen.

## Controle achteraf

Start de audit eenmalig handmatig via `systemd` en controleer zowel de timerstatus als de loguitvoer.

```bash safe
sudo systemctl start security-audit.service
systemctl list-timers security-audit.timer --no-pager
journalctl -u security-audit.service -n 20 --no-pager
```

---
id: auto-sec-soar-incident-enrichment-script
title: Eerste incidentverrijking automatiseren met Python voor DNS, WHOIS en threat feeds
category: automatisering
subcategory: Security-automatisering
description: Verdachte IP-adressen automatisch verrijken met reverse DNS, RDAP-eigenaarsgegevens en een threat-intelligence API in een gestructureerd JSON-rapport.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, REST API, DNS, RDAP, SOAR]
tags: [SOAR, incident response, enrichment, Python, RDAP, DNS, threat intelligence, SOC, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [secrets-uit-scripts-houden-keuzehulp, script-injectie-en-geheimen-reviewchecklist, auto-sec-lynis-openscap-compliance-audit]
status: practice
errorcodes: []
source: Python Standard Library & IANA RDAP | https://docs.python.org/3/library/ipaddress.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een SIEM-alert verliest een analist vaak waardevolle minuten aan handmatige lookups voor reverse DNS, netwerkeigenaar (WHOIS/RDAP) en reputatiescores. Met een lichtgewicht Python-verrijkingsscript automatiseer je deze eerste triage-stap, zodat elk incident direct met betrouwbare, gestructureerde context in het ticketsysteem of SOAR-playbook belandt.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `ipaddress.ip_address()` | Valideert IPv4/IPv6-invoer en herkent private bereiken | Voorkomt dat interne RFC1918-IP's naar externe API's lekken |
| `socket.gethostbyaddr()` | Voert een reverse DNS (PTR) lookup uit | Herkennen van bekende cloud- of mailproviders |
| `https://rdap.org/ip/<ip>` | Gestandaardiseerde JSON-opvolger van WHOIS | ASN, landcode en netwerknaam betrouwbaar uitlezen |
| `os.environ.get("ABUSEIPDB_KEY")` | Leest optionele threat-feed API-sleutel uit omgeving | Geen hardgecodeerde sleutels in broncode |
| `timeout=5` op HTTP-aanroepen | Voorkomt hangende scripts bij trage externe diensten | Betrouwbare uitvoering in SOAR-pipelines |
| Gestructureerde JSON-output | Schrijft resultaat naar `stdout` | Direct verwerkbaar door `jq`, TheHive of SIEM-webhooks |

## Stappenplan en voorbeeldscript

Sla het onderstaande script op als `enrich_ip.py` en installeer `requests` in een virtuele omgeving (`pip install requests`). Het script weigert interne IP-adressen naar externe API's te sturen en vangt netwerkfouten per bron netjes af.

```python safe
#!/usr/bin/env python3
"""Verrijkt een publiek IP-adres met rDNS, RDAP en optioneel AbuseIPDB."""

import argparse
import ipaddress
import json
import os
import socket
import sys
from datetime import datetime, timezone
import requests

TIMEOUT = 5


def lookup_rdns(ip_str: str) -> str | None:
    try:
        host, _, _ = socket.gethostbyaddr(ip_str)
        return host
    except socket.herror:
        return None


def lookup_rdap(ip_str: str) -> dict:
    url = f"https://rdap.org/ip/{ip_str}"
    try:
        resp = requests.get(url, timeout=TIMEOUT, headers={"Accept": "application/rdap+json"})
        resp.raise_for_status()
        data = resp.json()
        return {
            "name": data.get("name"),
            "country": data.get("country"),
            "handle": data.get("handle"),
            "start_address": data.get("startAddress"),
            "end_address": data.get("endAddress"),
        }
    except requests.RequestException as err:
        return {"error": str(err)}


def lookup_abuseipdb(ip_str: str, api_key: str) -> dict:
    url = "https://api.abuseipdb.com/api/v2/check"
    headers = {"Key": api_key, "Accept": "application/json"}
    params = {"ipAddress": ip_str, "maxAgeInDays": "90"}
    try:
        resp = requests.get(url, headers=headers, params=params, timeout=TIMEOUT)
        resp.raise_for_status()
        d = resp.json().get("data", {})
        return {
            "abuse_confidence_score": d.get("abuseConfidenceScore"),
            "total_reports": d.get("totalReports"),
            "isp": d.get("isp"),
            "usage_type": d.get("usageType"),
        }
    except requests.RequestException as err:
        return {"error": str(err)}


def main() -> int:
    parser = argparse.ArgumentParser(description="IP-incidentverrijking")
    parser.add_argument("ip", help="Te verrijken IPv4- of IPv6-adres")
    args = parser.parse_args()

    try:
        ip_obj = ipaddress.ip_address(args.ip)
    except ValueError:
        print(json.dumps({"error": f"Ongeldig IP-adres: {args.ip}"}), file=sys.stderr)
        return 2

    result = {
        "indicator": str(ip_obj),
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "is_global": ip_obj.is_global,
        "rdns": lookup_rdns(str(ip_obj)),
    }

    if not ip_obj.is_global:
        result["note"] = "Niet-publiek IP; externe lookups overgeslagen"
        print(json.dumps(result, indent=2))
        return 0

    result["rdap"] = lookup_rdap(str(ip_obj))
    api_key = os.environ.get("ABUSEIPDB_KEY")
    if api_key:
        result["abuseipdb"] = lookup_abuseipdb(str(ip_obj), api_key)
    else:
        result["abuseipdb"] = {"skipped": "ABUSEIPDB_KEY niet ingesteld"}

    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

Voer het script uit met een publiek testadres en optioneel de API-sleutel in de omgeving.

```bash safe
export ABUSEIPDB_KEY="<API_TOKEN>"
python3 enrich_ip.py 198.51.100.42
```

## Voorbeeld

```text output
{
  "indicator": "198.51.100.42",
  "timestamp_utc": "2026-12-09T12:10:04.218900+00:00",
  "is_global": true,
  "rdns": null,
  "rdap": {
    "name": "TEST-NET-2",
    "country": "US",
    "handle": "NET-198-51-100-0-1",
    "start_address": "198.51.100.0",
    "end_address": "198.51.100.255"
  },
  "abuseipdb": {
    "abuse_confidence_score": 0,
    "total_reports": 0,
    "isp": "IANA Special Purpose",
    "usage_type": "Reserved"
  }
}
```

## Veelvoorkomende fouten

- **Interne IP-adressen naar externe threat feeds sturen**: Zonder de controle op `ip_obj.is_global` lek je mogelijk interne netwerkinformatie of krijg je onbruikbare foutmeldingen van publieke API's.
- **Geen timeouts op HTTP-aanroepen**: Zonder `timeout=5` kan één onbereikbare RDAP-server een hele SOAR-wachtrij blokkeren.
- **Rate-limiting bij bulk-verrijking**: Verrijk je honderden IP's uit een logbestand, ontdubbel de lijst eerst met `set()` en voeg caching (bijv. 1 uur lokaal) toe om API-limieten te sparen.
- **Geen invoervalidatie**: Ongevalideerde alertvelden direct in een URL plakken kan leiden tot SSRF of ongeldige paden; `ipaddress.ip_address()` sluit dit volledig uit.

## Controle achteraf

Test het script op zowel een privaat IP-adres (moet externe lookups overslaan) als een ongeldig adres (moet exitcode `2` geven).

```bash safe
python3 enrich_ip.py 10.20.30.40 | jq '.is_global, .note'
python3 enrich_ip.py "geen-ip"; echo "Exitcode: $?"
```

---
id: auto-sec-ssh-ca-kortlevende-certificaten
title: Statische SSH-keys vervangen door kortlevende SSH-certificaten met een eigen SSH CA
category: automatisering
subcategory: PKI en certificaten
description: Beheer van losse authorized_keys-bestanden uitfaseren door kortlevende OpenSSH-gebruikerscertificaten uit te geven via een eigen SSH Certificate Authority.
kind: procedure
platform: Linux / OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH CA, step-ca, HashiCorp Vault, PKI]
tags: [SSH, SSH CA, certificaten, PKI, kortlevend, zero trust, OpenSSH, ssh-keygen, security]
wp: [B1-K2-W2, P2-K1-W2]
related: [auto-sec-vault-approle-oidc-login, auto-sec-acme-dns01-wildcard-certificaten, auto-sec-lynis-openscap-compliance-audit]
status: practice
errorcodes: []
source: OpenSSH Manual & Smallstep Documentation | https://smallstep.com/docs/step-ca/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische SSH-sleutels in `~/.ssh/authorized_keys` verouderen snel, zijn lastig in te trekken wanneer een beheerder uit dienst gaat en vereisen continue synchronisatie over alle servers. Met een OpenSSH Certificate Authority (CA) vertrouwen servers één publieke CA-sleutel en krijgen beheerders automatisch kortlevende SSH-certificaten (bijvoorbeeld 8 uur geldig) na authenticatie via een IdP of HashiCorp Vault.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `TrustedUserCAKeys` | `sshd_config`-optie met het pad naar de publieke CA-sleutel | Server vertrouwt alle certificaten gesigneerd door deze CA |
| `ssh-keygen -s <ca>` | Ondertekent een gebruikers-publieke sleutel tot certificaat | Handmatig testen of eenvoudige interne CA |
| `-V +8h` | Stelt de geldigheidsduur in (bijv. 8 uur) | Beperkt risico bij gelekte sleutel zonder revocation-lijst |
| `-n <principals>` | Bepaalt met welke Linux-gebruikersnamen ingelogd mag worden | Scheiding tussen `beheerder` en `deploy` |
| `-I <key_id>` | Unieke identificatie die in `/var/log/auth.log` verschijnt | Volledige herleidbaarheid naar individuele medewerker |
| `step ssh login` / Vault SSH | Automatische certificaatuitgifte na OIDC/MFA-login | Productieklare uitgifte zonder directe toegang tot CA-key |

## Stappenplan en voorbeeldscript

Maak eerst op een beveiligd beheersysteem (of in HashiCorp Vault / `step-ca`) een CA-sleutelpaar aan en kopieer uitsluitend de publieke sleutel `user_ca.pub` naar de doelservers.

```bash change
# Op het CA-beheersysteem: SSH User CA genereren (bescherm met sterke passphrase of HSM/Vault)
ssh-keygen -t ed25519 -f ./user_ca -C "Interne SSH User CA"

# Voorbeeld van kortlevend certificaat signeren voor een beheerder (8 uur geldig)
ssh-keygen -s ./user_ca \
  -I "j.de.vries@voorbeeld.nl" \
  -n beheerder,ubuntu \
  -V +8h \
  ~/.ssh/id_ed25519.pub
```

Configureer OpenSSH op elke doelserver (bij voorkeur via Ansible) om de publieke CA-sleutel te vertrouwen en test de configuratie voordat je `sshd` herlaadt.

```bash change
sudo install -m 0644 -o root -g root user_ca.pub /etc/ssh/user_ca.pub

sudo tee /etc/ssh/sshd_config.d/20-ssh-ca.conf > /dev/null <<'EOF'
TrustedUserCAKeys /etc/ssh/user_ca.pub
PubkeyAuthentication yes
PasswordAuthentication no
EOF

# Syntaxis controleren vóór herladen om lock-out te voorkomen
sudo sshd -t
sudo systemctl reload ssh
```

In een geautomatiseerde productieomgeving met `step-ca` of HashiCorp Vault vragen gebruikers hun kortlevende certificaat direct aan via OIDC/SSO zonder dat de CA-sleutel ooit het kluissysteem verlaat:

```bash safe
# Voorbeeld met Smallstep CLI (opent OIDC-login en laadt certificaat in ssh-agent)
step ssh login j.de.vries@voorbeeld.nl --provisioner oidc-entra

# Voorbeeld met HashiCorp Vault SSH Secrets Engine
vault write -field=signed_key ssh-client-signer/sign/beheerder-rol \
  public_key=@"$HOME/.ssh/id_ed25519.pub" > "$HOME/.ssh/id_ed25519-cert.pub"
```

## Voorbeeld

```text output
/home/jdevries/.ssh/id_ed25519-cert.pub:
        Type: ssh-ed25519-cert-v01@openssh.com user certificate
        Public key: ED25519-CERT SHA256:AbCdEfGhIjKlMnOpQrStUvWxYz0123456789
        Signing CA: ED25519 SHA256:9876543210ZyXwVuTsRqPoNmLkJiHgFeDcBa (using ssh-ed25519)
        Key ID: "j.de.vries@voorbeeld.nl"
        Serial: 0
        Valid: from 2026-12-09T09:00:00 to 2026-12-09T17:00:00
        Principals:
                beheerder
                ubuntu
        Extensions:
                permit-pty
                permit-user-rc
```

## Veelvoorkomende fouten

- **Tijdsverschil tussen CA en doelserver**: Als NTP op een server achterloopt, weigert `sshd` een vers uitgegeven certificaat met `Certificate invalid: not yet valid`. Gebruik `chrony` of `systemd-timesyncd` op alle hosts en eventueel `-V -5m:+8h` voor kleine tijdsmarge.
- **Ontbrekende principal**: Als de Linux-gebruiker waarmee je inlogt niet in `Principals` staat, wijst `sshd` het certificaat af. Gebruik nooit een leeg `-n`-veld (wildcard), want dat geeft toegang tot alle accounts inclusief `root`.
- **Statische keys laten staan**: Zolang oude sleutels in `~/.ssh/authorized_keys` blijven staan, blijft de oude toegangsweg open. Verwijder deze na migratie of zet `AuthorizedKeysFile none` voor beheerde accounts.
- **CA-privésleutel op een reguliere laptop**: Als de CA-privésleutel uitlekt, kan een aanvaller certificaten voor alle servers aanmaken. Beheer de CA in productie altijd via HashiCorp Vault of `step-ca` met audit-logging.

## Controle achteraf

Inspecteer het uitgegeven certificaat op geldigheidsduur en principals, en controleer na een test-login of de `Key ID` netjes in de SSH-authenticatieregistratie van de server staat.

```bash safe
ssh-keygen -L -f ~/.ssh/id_ed25519-cert.pub
sudo grep 'Accepted publickey' /var/log/auth.log | tail -n 5
```

---
id: auto-sec-key-rotation-azure-keyvault-event
title: Automatische secret- en certificaatrotatie triggeren met Azure Key Vault en Event Grid
category: automatisering
subcategory: Secrets Management
description: Near-expiry gebeurtenissen vanuit Azure Key Vault koppelen aan Event Grid en een PowerShell Azure Function om geheimen en certificaten automatisch te roteren.
kind: procedure
platform: Azure / PowerShell 7
difficulty: gevorderd
tech: [Azure Key Vault, Azure Event Grid, Azure Functions, PowerShell, Managed Identity]
tags: [Azure, Key Vault, Event Grid, Azure Functions, rotatie, secrets, certificaten, Managed Identity, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-sec-external-secrets-operator-k8s, auto-sec-acme-dns01-wildcard-certificaten, powershell-credentialmanager-secretmanagement-vault, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: Microsoft Learn Azure Key Vault Documentation | https://learn.microsoft.com/en-us/azure/key-vault/secrets/tutorial-rotation | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verlopen API-sleutels, databasewachtwoorden of TLS-certificaten zijn een veelvoorkomende oorzaak van productiestoringen. Azure Key Vault stuurt standaard 30 dagen vóór de vervaldatum een `SecretNearExpiry`- of `CertificateNearExpiry`-event naar Azure Event Grid. Door dit event te koppelen aan een Azure Function met Managed Identity roteer je geheimen volledig geautomatiseerd en zonder opgeslagen beheercredentials.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Microsoft.KeyVault.SecretNearExpiry` | Event dat vuurt wanneer een secret bijna verloopt | Trigger voor automatische wachtwoord- of sleutelrotatie |
| `Microsoft.KeyVault.CertificateNearExpiry` | Event voor bijna verlopende certificaten | Melding of geautomatiseerde vernieuwingsflow |
| Event Grid Subscription | Routeert Key Vault-events naar een webhook of Function | Event-driven architectuur zonder polling |
| System-Assigned Managed Identity | Identiteit van de Azure Function zonder wachtwoord | Veilig toegang geven tot Key Vault via Azure RBAC |
| `Key Vault Secrets Officer` | Azure RBAC-rol voor lezen en schrijven van nieuwe versies | Least-privilege rechten voor het rotatiescript |
| `Set-AzKeyVaultSecret` | Schrijft een nieuwe versie met vernieuwde `-Expires`-datum | Behoudt oude versie tijdelijk voor zero-downtime overgang |

## Stappenplan en voorbeeldscript

Koppel eerst de Managed Identity van de Azure Function aan de juiste RBAC-rol op de Key Vault en maak de Event Grid-subscription aan via Azure CLI.

```bash change
SUBSCRIPTION_ID="<AZURE_SUBSCRIPTION_ID>"
RG="rg-security-prod"
KV_NAME="kv-prod-voorbeeld"
FUNC_APP="func-kv-rotator"
FUNC_NAME="RotateSecretTrigger"

# 1. Principal ID van de Function App ophalen en RBAC-rol toekennen op Key Vault
PRINCIPAL_ID=$(az functionapp identity show \
  --resource-group "$RG" --name "$FUNC_APP" --query principalId -o tsv)

KV_ID=$(az keyvault show \
  --resource-group "$RG" --name "$KV_NAME" --query id -o tsv)

az role assignment create \
  --assignee-object-id "$PRINCIPAL_ID" \
  --assignee-principal-type ServicePrincipal \
  --role "Key Vault Secrets Officer" \
  --scope "$KV_ID"

# 2. Event Grid-subscription aanmaken voor NearExpiry-events
FUNC_ID="/subscriptions/${SUBSCRIPTION_ID}/resourceGroups/${RG}/providers/Microsoft.Web/sites/${FUNC_APP}/functions/${FUNC_NAME}"

az eventgrid event-subscription create \
  --name "kv-secret-near-expiry" \
  --source-resource-id "$KV_ID" \
  --endpoint-type azurefunction \
  --endpoint "$FUNC_ID" \
  --included-event-types Microsoft.KeyVault.SecretNearExpiry
```

Verwerk het Event Grid-event in `run.ps1` van de PowerShell Azure Function. Het script genereert een cryptografisch sterk nieuw geheim, werkt eerst de doelservice bij (via de eigen providerfunctie) en slaat pas daarna de nieuwe versie in Key Vault op.

```powershell change
param($eventGridEvent, $TriggerMetadata)

$ErrorActionPreference = 'Stop'
$vaultName  = $eventGridEvent.data.VaultName
$secretName = $eventGridEvent.data.ObjectName

Write-Information "Rotatie gestart voor secret '$secretName' in vault '$vaultName'"

# Huidig secret ophalen om metadata (zoals ValidityDays) uit tags te lezen
$huidig = Get-AzKeyVaultSecret -VaultName $vaultName -Name $secretName
$geldigheidsDagen = if ($huidig.Tags['ValidityDays']) { [int]$huidig.Tags['ValidityDays'] } else { 90 }

# Cryptografisch veilig nieuw wachtwoord genereren (32 random bytes -> Base64)
$bytes = [byte[]]::new(32)
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$nieuwGeheim = [Convert]::ToBase64String($bytes)
$secureWaarde = ConvertTo-SecureString -String $nieuwGeheim -AsPlainText -Force

# Hier vindt de API-call plaats om het nieuwe geheim op de doelservice (bijv. SQL/Storage) in te stellen
# Voorbeeld: Set-DoelServiceCredential -SecretName $secretName -NewPassword $secureWaarde

$nieuweVervaldatum = (Get-Date).ToUniversalTime().AddDays($geldigheidsDagen)
Set-AzKeyVaultSecret `
    -VaultName $vaultName `
    -Name $secretName `
    -SecretValue $secureWaarde `
    -Expires $nieuweVervaldatum `
    -Tag $huidig.Tags | Out-Null

Write-Information "Nieuwe versie opgeslagen voor '$secretName'; geldig tot $($nieuweVervaldatum.ToString('o'))"
```

## Voorbeeld

```text output
2026-12-09T14:05:11Z [Information] Rotatie gestart voor secret 'webapp-api-key' in vault 'kv-prod-voorbeeld'
2026-12-09T14:05:13Z [Information] Nieuwe versie opgeslagen voor 'webapp-api-key'; geldig tot 2027-03-09T14:05:12.8412000Z
2026-12-09T14:05:13Z [Information] Executed 'Functions.RotateSecretTrigger' (Succeeded, Id=7c4a91e2-...)
```

## Veelvoorkomende fouten

- **Geen vervaldatum (`Expires`) op het secret ingesteld**: Key Vault stuurt alleen `SecretNearExpiry`-events als een secret daadwerkelijk een vervaldatum heeft. Stel altijd `-Expires` in bij aanmaak en rotatie.
- **Single-credential rotatie veroorzaakt korte downtime**: Als je een actief wachtwoord direct overschrijft vóórdat applicaties de nieuwe versie ophalen, falen verbindingen. Gebruik bij voorkeur het dual-key patroon (twee sleutels afwisselend roteren) zodat de oude sleutel nog even geldig blijft.
- **Event Grid-loop bij `SecretNewVersionCreated`**: Koppel een rotatiefunctie nooit aan `SecretNewVersionCreated` zonder filtering, anders triggert elke nieuwe versie direct een nieuwe rotatie.
- **Ontbrekende `Az.KeyVault`-module in `requirements.psd1`**: Schakel Managed Dependencies in `host.json` in en pin `'Az.KeyVault' = '6.*'` in `requirements.psd1`, anders faalt de Function bij cold start.

## Controle achteraf

Controleer of de Event Grid-subscription actief is en verifieer na een test met een kortlopend test-secret dat er een nieuwe versie met bijgewerkte vervaldatum in Key Vault is verschenen.

```bash safe
az eventgrid event-subscription show \
  --name "kv-secret-near-expiry" \
  --source-resource-id "$KV_ID" \
  --query "{provisioningState:provisioningState, eventTypes:filter.includedEventTypes}"

az keyvault secret list-versions \
  --vault-name "$KV_NAME" \
  --name "webapp-api-key" \
  --query "[].{enabled:attributes.enabled, created:attributes.created, expires:attributes.expires}" \
  -o table
```
