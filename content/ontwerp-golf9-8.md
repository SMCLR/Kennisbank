---
id: ontwerp-passwordless-fido2-whfb-migratieplan
title: Migratieplan naar wachtwoordloos inloggen (FIDO2, Windows Hello for Business, Passkeys) ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader en gefaseerd migratieplan om een organisatie veilig over te zetten van wachtwoorden met MFA naar phishingbestendig wachtwoordloos inloggen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, IAM]
tags: [passwordless, fido2, webauthn, whfb, passkeys, phishingbestendig, mfa, authenticatie, migratieplan]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-conditional-access-beleidsmatrix, zero-trust-architectuur-ontwerp-principes, ontwerp-identiteitsbeheer-hybride-entra-ad-keuzes, ontwerp-privileged-access-paw-bastion]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele wachtwoorden met SMS- of push-MFA blijven kwetsbaar voor adversary-in-the-middle (AiTM) phishing en MFA-moeheid. Met een gestructureerd migratieplan naar wachtwoordloos inloggen (Windows Hello for Business, FIDO2-beveiligingssleutels en gesynchroniseerde of apparaatgebonden passkeys) verhoog je de weerbaarheid aanzienlijk terwijl de gebruikerservaring sneller en eenvoudiger wordt.

## Ontwerpprincipes en afwegingen

Wachtwoordloos betekent niet dat elke gebruiker exact dezelfde methode gebruikt. Een robuust ontwerp koppelt persona's (kantoorwerker, beheerder, zorgmedewerker op gedeelde werkplek, externe partner) aan een primaire phishingbestendige methode en een herstelproces zonder zwakke terugval naar alleen een wachtwoord.

| Methode | Phishingbestendig (FIDO2/PKI) | Geschikt voor persona | Beheer- en herstelrisico |
| --- | --- | --- | --- |
| Windows Hello for Business (Cloud Kerberos Trust) | Ja (TPM-gebonden sleutel) | Vaste Windows-werkplek / hybride kantoor | Laag; uitrol via MDM/Intune en PIN-resetbeleid |
| FIDO2-beveiligingssleutel (USB-C / NFC) | Ja (hardwaregebonden) | Beheerders, gedeelde werkplekken, hoge beveiliging | Middel; altijd twee sleutels (primair + reserve) uitgeven |
| Apparaatgebonden Passkey (Authenticator / MDM) | Ja (WebAuthn) | Mobiele medewerkers en BYOD-scenario's | Middel; afhankelijk van zakelijke smartphone en OS-versie |
| Temporary Access Pass (TAP) | Tijdelijk (tijdgebonden eenmalig) | Onboarding en accountherstel (bootstrap) | Hoog bij zwakke identiteitscontrole aan de servicedesk |

## Aanpak en sjabloon

De migratie slaagt alleen als je vooraf de legacy-afhankelijkheden (NTLMv2, LDAP simple bind, RDP zonder WebAuthn-redirection, Wi-Fi met MSCHAPv2) in kaart brengt en de uitrol per gebruikersgroep faseert. Gebruik onderstaand migratiesjabloon als blauwdruk.

```text safe
Migratieplan Passwordless (5-fasenontwerp)
Fase 0 - Randvoorwaarden en inventarisatie:
- Inventariseer alle apps met legacy-authenticatie (POP/IMAP/SMTP, NTLM, RADIUS)
- Richt Cloud Kerberos Trust in voor hybride on-premises toegang (SMB/file shares)
- Definieer Authentication Strengths (Phishing-resistant MFA) in de IdP

Fase 1 - Onboarding en herstelproces (Bootstrap):
- Vervang initiële wachtwoorden door tijdgebonden Temporary Access Pass (TAP, 1-2 uur)
- Leg servicedesk-verificatieprotocol vast (video-ID of leidinggevende) voor TAP-uitgifte
- Zorg voor twee break-glass accounts op aparte FIDO2-sleutels in fysieke kluis

Fase 2 - Pilot en beheerders (Tier-0/Tier-1):
- Verplicht FIDO2-sleutel + WHfB op PAW voor alle beheerders
- Blokkeer SMS, spraakoproep en TOTP als MFA-methode voor beheerdersrollen

Fase 3 - Gefaseerde uitrol per persona:
- Kantoorpersoneel: Windows Hello for Business + Passkey op zakelijke telefoon
- Gedeelde werkplekken (zorg/balie): NFC FIDO2-sleutel of smartcard met fast user switching
- Verhoog Conditional Access per groep naar 'Phishing-resistant MFA'

Fase 4 - Afbouw wachtwoordafhankelijkheid:
- Verwijder wachtwoord als primaire loginoptie via Web Sign-in / Passwordless Experience
- Monitor aanmeldlogs op resterende wachtwoord- en legacy-aanmeldingen
```

## Voorbeeld

Een regionale zorginstelling met 950 medewerkers (600 zorgverleners op gedeelde tablets/werkplekken, 320 kantoor- en ondersteuningsmedewerkers, 30 IT-beheerders) migreert in 6 maanden naar wachtwoordloos inloggen. De organisatie gebruikt hybride Active Directory met Entra ID en een EPD-applicatie via SAML 2.0.

```text output
Persona-indeling en doelarchitectuur zorginstelling:
- IT-beheerders (30):
  Primair : 2x FIDO2 USB-C sleutel (primair + reserve)
  Beleid  : Conditional Access vereist uitsluitend Phishing-resistant MFA
- Kantoorpersoneel (320):
  Primair : Windows Hello for Business (Cloud Kerberos Trust via Intune)
  Backup  : Apparaatgebonden Passkey in Authenticator op zakelijke smartphone
- Zorgverleners op gedeelde werkplekken (600):
  Primair : NFC-geschikte FIDO2-sleutel aan persoonsgebonden keycord
  Voordeel: Inloggen op gedeelde kiosk-pc en EPD binnen 4 seconden zonder wachtwoord

Resultaat na 6 maanden:
- 96% van de interactieve aanmeldingen verloopt phishingbestendig
- Servicedesk-tickets voor wachtwoordresets gedaald met 74%
- Resterende 4% betreft legacy-kopieerapparaten (verplaatst naar apart VLAN met certificaatauthenticatie)
```

## Veelvoorkomende fouten

- **Wachtwoordherstel via zwakke verificatie open laten**: als een aanvaller via social engineering bij de servicedesk zonder strenge identiteitscontrole een TAP of nieuwe FIDO2-sleutel kan registreren, is de hele phishingbestendigheid omzeild.
- **Geen Cloud Kerberos Trust of PKI inrichten in hybride omgevingen**: gebruikers kunnen dan wel wachtwoordloos inloggen op Windows, maar krijgen alsnog wachtwoordprompts bij on-premises file shares en printers.
- **Slechts één FIDO2-sleutel per beheerder uitgeven**: bij verlies of defect ontstaat directe uitval van beheertoegang en wordt men verleid om tijdelijk zwakkere uitzonderingen in te schakelen.
- **SMS en push-notificaties actief laten als terugvaloptie**: zolang zwakkere methoden beschikbaar blijven in hetzelfde Conditional Access-beleid, dwingt een AiTM-phishingsite de gebruiker eenvoudig naar de zwakste methode.

## Controle achteraf

- Controleer in de aanmeldlogs of voor alle gemigreerde doelgroepen 0 procent legacy-authenticatie en 0 procent niet-phishingbestendige MFA voorkomt.
- Test het volledige onboarding- en verliesproces (TAP-uitgifte, registratie nieuwe sleutel, intrekken verloren sleutel) met de servicedesk.
- Verifieer of on-premises bronnen (SMB-shares, interne webapps) naadloos werken met Windows Hello for Business zonder wachtwoordprompt.
- Bevestig dat de twee break-glass accounts periodiek (minimaal per kwartaal) getest worden met hun fysieke FIDO2-sleutels.
---
id: ontwerp-machine-identities-workload-identity
title: Machine-identiteiten, Managed Identities en workload-authenticatie zonder statische secrets ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpprincipes en architectuurkeuzes om applicaties, containers en CI/CD-pipelines veilig te laten authenticeren zonder langlevende wachtwoorden of API-sleutels.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Security, IAM]
tags: [workload-identity, managed-identity, oidc, federatie, machine-identiteit, zero-secrets, certificates, ci-cd, spiffe]
wp: [P2-K1-W1, B1-K2-W1]
related: [applicatiegeheimen-lifecycle-architectuur, ontwerp-service-accounts-beheer-rotatiebeleid, ontwerp-federatie-saml-oidc-oauth2-keuze, zero-trust-architectuur-ontwerp-principes]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne cloud- en hybride infrastructuren overtreft het aantal niet-menselijke identiteiten (applicaties, microservices, containers, scripts en CI/CD-pipelines) het aantal menselijke gebruikers vaak met een factor tien. Statische client secrets en langlevende API-keys lekken regelmatig via broncode, logbestanden of configuratiebeheer en veroorzaken storingen wanneer ze verlopen. Dit ontwerp vervangt statische secrets door kortlevende, cryptografisch gebonden workload-identiteiten.

## Ontwerpprincipes en afwegingen

Het kernprincipe van moderne workload-authenticatie is *secretless by default*: het platform verstrekt op basis van cryptografische attestatie een kortlevend token (vaak 15 tot 60 minuten geldig) in plaats van dat een beheerder handmatig een wachtwoord opslaat. Kies het mechanisme op basis van waar de workload draait en waar het doelsysteem staat.

| Mechanisme | Werking | Gebruikssituatie | Levensduur credential |
| --- | --- | --- | --- |
| System-assigned Managed Identity / IAM Role | Gekoppeld aan levenscyclus van één cloudresource (VM, Function) | Enkele cloudservice met unieke rechten | Automatisch kortlevend token |
| User-assigned Managed Identity | Zelfstandige identiteit, koppelbaar aan meerdere resources | Gedeelde microservices of vooraf geprovisioneerde IaC-stacks | Automatisch kortlevend token |
| Workload Identity Federation (OIDC) | Vertrouwensrelatie tussen externe IdP (GitHub, GitLab, Kubernetes) en cloud | CI/CD-pipelines en cross-cloud workloads zonder secrets | Kortlevend OIDC-token (minuten) |
| X.509 mTLS / SPIFFE (SPIRE) | Automatisch geroteerde kortlevende clientcertificaten | On-premises workloads, hybride Kubernetes en service mesh | Uren tot 1 dag (automatische rotatie) |

## Aanpak en sjabloon

Classificeer elke machine-identiteit op eigenaar, omgeving (OTAP), authenticatiemethode en minimaal benodigde rechten (least privilege). Blokkeer in nieuwe ontwerpen het aanmaken van langlevende client secrets via policy-as-code.

```yaml
# Ontwerpsjabloon Workload Identity Governance (secretless standaard)
workload_identity_policy:
  naming_convention: "wid-<omgeving>-<domein>-<applicatie>-<rol>"
  default_auth_order:
    - 1_platform_managed_identity
    - 2_oidc_workload_identity_federation
    - 3_short_lived_mtls_certificate
    - 4_vault_dynamic_secret_exception_only
  federation_constraints:
    subject_claim_strict_match: true   # Bind aan exacte repo + branch/environment
    allow_wildcard_subjects: false
    max_token_lifetime_minutes: 60
  lifecycle_and_ownership:
    mandatory_tags: [owner_team, cost_center, environment, data_classification]
    review_interval_days: 90
    auto_disable_unused_days: 60
  monitoring:
    alert_on_impossible_ip_or_asn: true
    alert_on_new_privilege_assignment: true
    log_retention_days: 365
```

## Voorbeeld

Een Nederlandse gemeente draait een eigen zaakgericht digitaal loket in Kubernetes (on-premises en cloud) en gebruikt GitHub Actions voor Infrastructure-as-Code (Terraform) deployments naar Azure. Voorheen gebruikte elke pipeline een service principal met een client secret dat jaarlijks handmatig werd vernieuwd en meerdere keren tot uitval leidde.

```text output
Transformatie naar secretless workload-identiteiten (gemeente):
1. CI/CD Deployment (GitHub Actions -> Azure):
   - Oud  : Service Principal met 12-maands client secret in repository secrets
   - Nieuw: User-assigned Managed Identity met OIDC Federated Credential
   - Claim: repo:gemeente-voorbeeld/infra-loket:environment:productie
   - Resultaat: 0 opgeslagen secrets, deployment alleen vanaf beveiligde productie-environment

2. Loket-API naar Key Vault en PostgreSQL:
   - Oud  : Connectiestring met databasewachtwoord in Kubernetes ConfigMap
   - Nieuw: Kubernetes Workload Identity (OIDC projected token) gekoppeld aan Managed Identity
   - Resultaat: Automatische tokenvernieuwing elke 45 minuten, geen wachtwoord in cluster

3. Legacy koppeling (on-premises printserver):
   - Uitzondering vastgelegd met kortlevend clientcertificaat via interne PKI (rotatie elke 30 dagen)
```

## Veelvoorkomende fouten

- **Te ruime OIDC subject-claims configureren**: het toestaan van elke branch of pull request in een Git-repository voor een productie-identiteit geeft elke ontwikkelaar met PR-rechten indirect toegang tot productie.
- **Één gedeelde Managed Identity gebruiken voor alle applicaties**: dit schendt het least-privilege principe en maakt bij een incident onmogelijk om rechten gericht in te trekken zonder andere diensten om te trekken.
- **Workload-identiteiten buiten Conditional Access en monitoring houden**: machine-identiteiten zijn vaak niet gebonden aan MFA, waardoor netwerkbeperkingen (IP/VNet-binding) en anomaliedetectie op tokengebruik cruciaal zijn.
- **Geen eigenaar registreren bij het aanmaken**: verweesde app-registraties en workload-identiteiten blijven jarenlang actief met hoge rechten nadat een project of leverancier is vertrokken.

## Controle achteraf

- Controleer via een geautomatiseerde audit of nieuwe productie-workloads geen statische client secrets of API-sleutels in broncode, CI/CD-variabelen of configuratiebestanden bevatten.
- Verifieer dat elke OIDC-federatiekoppeling is beperkt tot specifieke repositories, branches of goedgekeurde deployment-omgevingen.
- Controleer of elke workload-identiteit een geldige eigenaar, strikt afgebakende RBAC-rollen en actieve logging naar de SIEM heeft.
---
id: ontwerp-just-in-time-privileged-access-ontwerp
title: Just-in-Time (JIT) en Just-Enough-Administration (JEA) beheerarchitectuur ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader voor het elimineren van permanente beheerrechten met tijdelijke rolactivatie (JIT), goedkeuringsstromen en taakspecifieke beheerbeperking (JEA).
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, IAM, Beheer]
tags: [jit, jea, pim, pam, privileged-access, least-privilege, zero-standing-access, goedkeuring, tiering]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-privileged-access-paw-bastion, ontwerp-segregation-of-duties-vier-ogen, identity-access-management-ontwerp-rbac-abac, zero-trust-architectuur-ontwerp-principes]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Permanente beheerrechten (*standing privileges*) vormen het belangrijkste doelwit bij ransomware-aanvallen en laterale beweging: een gecompromitteerd beheeraccount geeft direct en onbeperkt toegang tot de kroonjuwelen. Met een gecombineerde Just-in-Time (JIT) en Just-Enough-Administration (JEA) architectuur krijgen beheerders uitsluitend tijdelijk de exact benodigde rechten voor een specifieke taak, met volledige audittrail.

## Ontwerpprincipes en afwegingen

JIT beperkt de *tijdsduur* van rechten (Zero Standing Access), terwijl JEA de *omvang* van toegestane acties beperkt (bijvoorbeeld alleen het herstarten van de printspooler of resetten van wachtwoorden, zonder volledige lokale administratorrechten). Beide vullen elkaar aan binnen een getierd beheermodel (Tier 0, Tier 1, Tier 2).

| Beheerlaag | Voorbeelden van rollen | JIT-duur (max) | Goedkeuring vereist | JEA / sessie-opname |
| --- | --- | --- | --- | --- |
| Tier 0 (Identiteit & PKI) | Global Admin, Domain Admin, PKI Admin | 1 tot 2 uur | Ja (vier-ogenprincipe) | Verplicht via PAW + volledige sessie-audit |
| Tier 1 (Servers & Cloud) | Virtualisatiebeheer, Exchange/SQL Admin, Contributor | 2 tot 4 uur | Ja bij productie-wijziging | JEA-endpoints voor standaardbeheer + bastionsessie |
| Tier 2 (Werkplekken & Servicedesk) | Helpdesk Admin, Endpoint Beheerder | 4 tot 8 uur | Nee (wel ticketnummer verplicht) | JEA voor veelvoorkomende taken (bijv. BitLocker/LAPS) |
| Noodtoegang (Break-Glass) | 2 cloud-only noodaccounts buiten PIM | Permanent (geïsoleerd) | N.v.t. (direct alarm bij gebruik) | Directe P1-alert naar SOC en CISO bij elke aanmelding |

## Aanpak en sjabloon

Richt JIT in via een Privileged Identity/Access Management-oplossing (zoals Entra PIM, CyberArk of Delinea) en koppel activatie aan een ticketnummer uit het ITSM-systeem. Bouw daarnaast JEA-profielen voor repeterende beheertaken op Windows- en Linux-servers (via PowerShell JEA of beperkte `sudoers`-regels).

```text safe
Ontwerpsjabloon JIT- en JEA-beleid per beheerrol
1. Roldefinitie en scope:
   - Rolnaam          : Bijv. Tier1-Server-Operator-Productie
   - Scope            : Alleen specifieke Resource Group / OU (nooit root-tenant)
   - Permanent toegewezen leden : 0 (Zero Standing Access)

2. JIT-activatievoorwaarden:
   - Authenticatie    : Phishingbestendige MFA (FIDO2 / WHfB) bij activatie
   - Motivatie        : Verplicht geldig ITSM-ticketnummer (INC/CHG)
   - Goedkeurders     : Minimaal 2 aangewezen collegabeheerders (zelfgoedkeuring geblokkeerd)
   - Maximale duur    : 2 uur (Tier 0) of 4 uur (Tier 1), daarna automatische intrekking

3. JEA-taakbeperking (voor standaardbeheer):
   - Windows          : PowerShell JEA Role Capability (alleen toegestane cmdlets/parameters)
   - Linux            : Strikt sudo-beleid per commando (geen ALL, geen shell escapes)
   - Logging          : Centrale transcript- en sessielogging (minimaal 1 jaar retentie)

4. Periodieke herbeoordeling:
   - Access Reviews   : Elke 90 dagen herbevestiging van 'Eligible' leden door teamleider
```

## Voorbeeld

Een middelgrote onderwijsinstelling met 180 servers en 12 systeembeheerders had voorheen 9 permanente Domain Admins en 12 permanente Global Admins. Na een security-audit wordt overgestapt op een JIT/JEA-architectuur.

```text output
Nieuwe beheerarchitectuur onderwijsinstelling:
- Permanene Domain Admins / Global Admins: 0 (exclusief 2 afgeschermde break-glass accounts)
- Eligible Global Admins: 4 senior beheerders (max 2 uur activatie, vier-ogen goedkeuring)
- Servicedesk (6 medewerkers):
  Geen lokale admin op servers; gebruiken JEA-endpoint voor:
  - Restart-Service (alleen Spooler, PrintMonitor)
  - Get-EventLog / Get-Service
  - Wachtwoordreset en TAP-uitgifte voor studenten (niet voor personeel/beheerders)
- Netwerk- en serverbeheer (6 medewerkers):
  JIT-activatie gekoppeld aan TOPdesk-wijzigingsnummer, toegang via Bastion met sessie-opname

Gemeten effect na 3 maanden:
- Aanvalsoppervlak door permanente beheerrechten met 100% gereduceerd
- 82% van de dagelijkse serverhandelingen uitgevoerd via JEA zonder verhoogde rolactivatie
```

## Veelvoorkomende fouten

- **Te lange activatietijden instellen (bijvoorbeeld 8 tot 24 uur voor Tier 0)**: beheerders activeren de rol dan elke ochtend routinematig, waardoor JIT feitelijk weer permanente toegang wordt.
- **Zelfgoedkeuring of een te kleine goedkeurdersgroep toestaan**: als een beheerder zichzelf mag goedkeuren vervalt de controle; als er maar één goedkeurder is, ontstaat bij ziekte of vakantie blokkade en druk om uitzonderingen te maken.
- **JEA-profielen toestaan met generieke escape-commando's**: op Linux geeft `sudo vi` of `sudo python` alsnog een root-shell; op Windows geeft `Invoke-Expression` volledige vrijheid.
- **Vergeten dat ook cloud- en SaaS-beheerportalen onder JIT vallen**: alleen Active Directory beveiligen terwijl back-upbeheer, firewallbeheer en M365 nog permanente admins hebben, laat kritieke aanvalspaden open.

## Controle achteraf

- Controleer of het aantal permanente leden in Tier-0 rollen (Global Admin, Domain Admin, Enterprise Admin) gelijk is aan nul, behoudens gedocumenteerde break-glass accounts.
- Test een volledige JIT-activatie inclusief MFA-prompt, ticketverificatie, goedkeuring door een tweede persoon en automatische intrekking na het verstrijken van de tijd.
- Verifieer dat JEA-sessies en bastionsessies daadwerkelijk worden doorgestuurd naar de centrale SIEM en dat alarmering afgaat bij activatie buiten kantoortijden.
---
id: ontwerp-ciam-klantportaal-authenticatie
title: Klant- en burgerauthenticatie (CIAM, DigiD, eHerkenning, OIDC) ontwerpen voor portalen
category: ontwerp
subcategory: Architectuur
description: Ontwerprichtlijnen voor veilige en gebruiksvriendelijke externe identiteits- en toegangsarchitectuur voor klant- en burgerportalen met CIAM en Nederlandse eID-stelsels.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, IAM, Web]
tags: [ciam, digid, eherkenning, eidas, oidc, klantportaal, betrouwbaarheidsniveau, avg, bsn, authenticatie]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-federatie-saml-oidc-oauth2-keuze, ontwerp-authenticatie-sso-federatie-keuze, ontwerp-conditional-access-beleidsmatrix, zero-trust-architectuur-ontwerp-principes]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe gebruikers zoals burgers, patiënten en zakelijke klanten stellen andere eisen aan identiteitsbeheer dan interne medewerkers. Customer Identity and Access Management (CIAM) scheidt externe identiteiten strikt van de interne medewerkers-directory, schaalt naar hoge aantallen gebruikers en ondersteunt erkende inlogmiddelen zoals DigiD, eHerkenning, eIDAS en passkeys met het juiste betrouwbaarheidsniveau.

## Ontwerpprincipes en afwegingen

Het belangrijkste uitgangspunt is het koppelen van het **betrouwbaarheidsniveau** (eIDAS-niveaus Laag, Substantieel, Hoog) aan de gevoeligheid van de data en transacties in het portaal. Bewaar bovendien nooit onnodig gevoelige identificatoren zoals het BSN buiten de wettelijk toegestane context (AVG-dataminimalisatie) en gebruik bij voorkeur een aparte CIAM-tenant of broker.

| Inlogmiddel | Doelgroep | Maximale eIDAS-niveau | Typisch protocol & koppelvlak |
| --- | --- | --- | --- |
| Eigen CIAM-account (e-mail + Passkey/MFA) | Consumenten, MKB-klanten | Laag tot Substantieel | OpenID Connect (OIDC) + WebAuthn |
| DigiD (App / ID-check) | Nederlandse burgers en patiënten | Substantieel / Hoog | SAML 2.0 / OIDC via koppelpunt (Logius) |
| eHerkenning (EH3 / EH4) | Nederlandse bedrijven en gemachtigden | Substantieel (EH3) / Hoog (EH4) | SAML 2.0 / OIDC via erkende makelaar (broker) |
| eIDAS Europees inloggen | Europese burgers en ondernemingen | Substantieel / Hoog | SAML 2.0 via Nederlands eIDAS-knooppunt |

## Aanpak en sjabloon

Scheid authenticatie (wie is de gebruiker?) strikt van autorisatie en machtigingen (namens wie mag deze persoon handelen?). Zeker bij zakelijke portalen (B2B) en zorgportalen (mantelzorgers, ouders) is gedelegeerd beheer of machtigingenbeheer een integraal onderdeel van het ontwerp.

```text safe
Ontwerpsjabloon CIAM- en Portaalauthenticatie
1. Scheiding van identiteitsdomeinen:
   - Interne medewerkers : Interne IdP (Entra ID / AD)
   - Externe gebruikers  : Aparte CIAM-tenant of eID-broker (geen mix met personeel)

2. Betrouwbaarheidsniveau en Step-up Authenticatie:
   - Basisinzage (algemene status)    : Niveau Laag of Substantieel
   - Gevoelige gegevens (medisch/BSN) : Minimaal Substantieel (DigiD App / EH3)
   - Kritieke transacties (wijziging IBAN/mandaat) : Step-up naar Hoog of extra MFA

3. Privacy en Token-ontwerp:
   - Gebruik pseudonieme interne gebruikers-ID (UUID / Pairwise Subject ID) in applicatiedatabase
   - Sla BSN of KvK-nummer alleen op bij wettelijke grondslag en versleuteld
   - Korte levensduur voor toegangstokens (15 min) en inactiviteitstime-out (15-30 min)

4. Misbruikbescherming en Audit:
   - Rate limiting, bot-detectie en credential-stuffing bescherming op login-endpoint
   - Logging van aanmeldingen, machtigingswijzigingen en mislukte pogingen (zonder wachtwoorden/BSN)
```

## Voorbeeld

Een Nederlandse zorgverlener met een online patiëntenportaal en een leveranciersportaal ontwerpt een nieuwe CIAM-architectuur. Patiënten bekijken medische dossiers en plannen afspraken; zakelijke ketenpartners (huisartsenpraktijken en apotheken) leveren verwijzingen aan.

```text output
Architectuurkeuze portaalauthenticatie (zorginstelling):
- Patiëntenportaal:
  Inlogmiddel : DigiD met ID-check (betrouwbaarheidsniveau Substantieel) via erkende broker
  Protocol    : Broker vertaalt SAML 2.0 (DigiD) naar OIDC (PKCE) richting portaal-API
  Machtiging  : Ondersteuning voor DigiD Machtigen (ouders en mantelzorgers)
  Sessie      : 15 minuten inactiviteitstime-out, geen persistente cookies op gedeelde pc

- Ketenpartnerportaal (B2B):
  Inlogmiddel : eHerkenning EH3 (met KvK-koppeling en dienstcatalogus-machtiging)
  Fallback    : Eigen CIAM-account met verplichte Passkey/FIDO2 voor buitenlandse partners
  Scheiding   : Volledig aparte CIAM-tenant, los van interne medewerkers-Entra-tenant

Compliance-check:
- Voldoet aan NEN 7510, AVG (dataminimalisatie) en DigiD-aansluitvoorwaarden (jaarlijks TPM-onderzoek)
```

## Veelvoorkomende fouten

- **Klanten en medewerkers in dezelfde interne directory plaatsen**: een configuratiefout in een groep of SharePoint-rechten geeft externe klanten dan onbedoeld inzage in interne bedrijfsdocumenten.
- **Het BSN gebruiken als primaire databasesleutel of URL-parameter**: het BSN komt dan terecht in applicatielogs, browsergeschiedenis en foutmeldingen, wat een ernstige AVG-overtreding is.
- **Geen rekening houden met machtigingen en vertegenwoordiging**: pas laat in het project ontdekken dat een medewerker namens een bedrijf (eHerkenning) of een ouder namens een kind moet inloggen leidt tot grote herbouw van het datamodel.
- **Sessiebeheer en logout (Single Logout) vergeten**: als de portaalsessie na sluiten van het tabblad uren actief blijft, kan een volgende gebruiker op een gedeelde computer gevoelige gegevens inzien.

## Controle achteraf

- Controleer of het gekozen betrouwbaarheidsniveau (Laag, Substantieel, Hoog) formeel is afgestemd op de risicoanalyse en wettelijke eisen (zoals Wdo, AVG of NEN 7510).
- Verifieer dat externe accounts technisch gescheiden zijn van de interne medewerkers-directory en geen toegang kunnen krijgen tot interne applicaties.
- Test de volledige keten inclusief foutafhandeling, inactiviteitstime-out, sessie-intrekking en beveiliging tegen credential stuffing.
- Controleer logbestanden op de afwezigheid van gevoelige persoonsgegevens zoals BSN, wachtwoorden en tokens.
---
id: ontwerp-federatie-saml-oidc-oauth2-keuze
title: Authenticatieprotocol kiezen in het ontwerp: SAML 2.0, OpenID Connect (OIDC) of OAuth 2.0
category: ontwerp
subcategory: Architectuur
description: Besliskader en vergelijking tussen SAML 2.0, OpenID Connect en OAuth 2.0 om per applicatietype het veiligste en best onderhoudbare federatieprotocol te kiezen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, IAM, API]
tags: [saml, oidc, oauth2, federatie, sso, pkce, jwt, authenticatie, autorisatie, protocolkeuze]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-authenticatie-sso-federatie-keuze, ontwerp-ciam-klantportaal-authenticatie, ontwerp-machine-identities-workload-identity, ontwerp-scim-automatische-provisioning-saas]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het koppelen van SaaS-applicaties, eigen webportalen, mobiele apps en API's aan een centrale Identity Provider (IdP) ontstaat vaak verwarring tussen SAML 2.0, OpenID Connect (OIDC) en OAuth 2.0. Een verkeerde protocolkeuze leidt tot onveilige tokenstromen, complexe certificaatvernieuwing of onnodig maatwerk. Dit artikel biedt een helder besliskader.

## Ontwerpprincipes en afwegingen

Het belangrijkste conceptuele onderscheid is het verschil tussen **authenticatie** (vaststellen wie de gebruiker is) en **autorisatie** (bepalen waar een applicatie namens de gebruiker of zichzelf bij mag). OAuth 2.0 is ontworpen voor autorisatie; OIDC voegt daar een gestandaardiseerde authenticatielaag (ID Token) bovenop toe. SAML 2.0 is een volwassen XML-gebaseerd federatieprotocol voor browsergebaseerde enterprise-SSO.

| Kenmerk | SAML 2.0 | OpenID Connect (OIDC) | OAuth 2.0 |
| --- | --- | --- | --- |
| Primair doel | Authenticatie (Web-SSO) | Authenticatie + basisprofiel (bovenop OAuth 2.0) | Autorisatie (API-toegang) |
| Tokenformaat | XML (SAML Assertion) | JSON (JWT: ID Token + Access Token) | Ondoorzichtig token of JWT (Access Token) |
| Geschikt voor | Enterprise SaaS, legacy webapps, DigiD/eHerkenning | Moderne webapps, SPA's, mobiele apps, microservices | Machine-to-machine API's, gedelegeerde API-toegang |
| Onderhoud & sleutelbeheer | Handmatige certificaatrotatie (vaak per 1-3 jaar) | Automatische sleutelrotatie via JWKS discovery endpoint | Automatische sleutelrotatie via JWKS discovery endpoint |
| Aanbevolen flow | SP-initiated POST binding | Authorization Code Flow met PKCE | Client Credentials (M2M) of Auth Code + PKCE |

## Aanpak en sjabloon

Hanteer een vaste voorkeursvolgorde in je architectuurprincipes: kies standaard OIDC voor alle nieuwe en moderne applicaties, gebruik OAuth 2.0 voor pure API-autorisatie en zet SAML 2.0 in wanneer een SaaS-leverancier of overheidsstelsel dit vereist. Verbied verouderde en onveilige flows zoals OAuth Implicit Flow en Resource Owner Password Credentials (ROPC).

```text safe
Beslisboom protocolkeuze voor applicatiekoppelingen
1. Betreft het machine-naar-machine API-toegang zonder ingelogde gebruiker?
   -> Kies OAuth 2.0 Client Credentials Flow (bij voorkeur met OIDC federatie of mTLS, geen statisch secret)

2. Betreft het een moderne webapp, Single Page Application (SPA) of mobiele app?
   -> Kies OpenID Connect (OIDC) met Authorization Code Flow + PKCE
   -> Gebruik bij SPA's bij voorkeur het Backend-for-Frontend (BFF) patroon voor veilige tokenopslag

3. Betreft het een bestaande SaaS-applicatie of Nederlands eID-koppelpunt?
   -> Ondersteunt de leverancier OIDC zonder meerkosten? Kies OIDC.
   -> Ondersteunt de leverancier alleen SAML 2.0? Kies SAML 2.0 (SP-initiated, gesigneerde assertions)

4. Altijd verboden in nieuwe ontwerpen:
   - OAuth 2.0 Implicit Grant (tokens lekken via browserhistorie/URL-fragment)
   - Resource Owner Password Credentials / ROPC (omzeilt MFA en phishingbestendige login)
   - SAML IdP-initiated SSO zonder extra bescherming (gevoelig voor CSRF/login-injectie)
```

## Voorbeeld

Een middelgroot logistiek bedrijf (400 medewerkers) koppelt drie nieuwe applicaties aan hun centrale Identity Provider: een modern eigen klantportaal (React SPA + .NET API), een SaaS HR-pakket en een nachtelijke koppeling tussen het WMS en het boekhoudsysteem.

```text output
Protocolkeuze per applicatie (logistiek MKB):
1. Klantportaal (React SPA + .NET API):
   - Keuze    : OpenID Connect (Authorization Code Flow + PKCE via BFF-backend)
   - Motivatie: Moderne JSON/JWT-verwerking, geen tokens in browser localStorage, automatische JWKS-rotatie

2. SaaS HR-pakket:
   - Keuze    : SAML 2.0 (SP-initiated) + SCIM 2.0 voor gebruikersprovisioning
   - Motivatie: Leverancier ondersteunt uitsluitend SAML 2.0 voor SSO; certificaatverloopdatum opgenomen in CMDB-bewaking (alert 60 dagen vooraf)

3. WMS -> Boekhoud-API (nachtelijke factuurkoppeling):
   - Keuze    : OAuth 2.0 Client Credentials Flow met clientcertificaat (mTLS)
   - Motivatie: Geen menselijke gebruiker betrokken; strikte API-scopes (invoices.write)
```

## Veelvoorkomende fouten

- **OAuth 2.0 misbruiken voor authenticatie zonder OIDC**: een applicatie die alleen een OAuth Access Token accepteert als bewijs van identiteit is kwetsbaar voor token-substitutie (confused deputy-aanvallen).
- **SAML-certificaatvernieuwing niet opnemen in beheer**: verlopen SAML signing-certificaten veroorzaken jaarlijks grote, onverwachte uitval van kritieke SaaS-applicaties op maandagochtend.
- **Access Tokens en Refresh Tokens opslaan in browser `localStorage`**: bij een Cross-Site Scripting (XSS)-kwetsbaarheid kan een aanvaller de tokens direct stelen; gebruik HTTP-only, Secure, SameSite cookies via een BFF.
- **Claims blind vertrouwen zonder handtekening- en audience-validatie**: als een API de `aud` (audience), `iss` (issuer) en `exp` (expiration) claims van een JWT niet strikt valideert, kunnen tokens van andere apps worden hergebruikt.

## Controle achteraf

- Controleer of alle OIDC- en OAuth 2.0-implementaties gebruikmaken van Authorization Code Flow met PKCE (of Client Credentials voor M2M) en dat Implicit/ROPC zijn uitgeschakeld.
- Verifieer of API's altijd de cryptografische handtekening, issuer, audience en verlooptijd van ontvangen tokens controleren.
- Controleer of alle SAML 2.0-certificaten zijn geregistreerd in het monitoring- of CMDB-systeem met tijdige verloopwaarschuwingen.
---
id: ontwerp-scim-automatische-provisioning-saas
title: Automatische gebruikersprovisioning en deprovisioning met SCIM 2.0 naar SaaS-applicaties ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpaanpak om gebruikersaccounts, groepslidmaatschappen en directe uitschakeling bij uitdiensttreding geautomatiseerd te synchroniseren naar SaaS-applicaties met SCIM 2.0.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, IAM, Cloud, Automatisering]
tags: [scim, provisioning, deprovisioning, saas, jml, iam, licentiebeheer, attributen, lifecycle]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-iam-joiner-mover-leaver-automatisering, ontwerp-gebruikersbeheer-lifecycle-hr-koppeling, ontwerp-federatie-saml-oidc-oauth2-keuze, identity-access-management-ontwerp-rbac-abac]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Single Sign-On (SSO) regelt alleen het inloggen, maar niet het aanmaken, bijwerken en op tijd verwijderen van gebruikersaccounts in SaaS-applicaties. Zonder geautomatiseerde provisioning blijven accounts van vertrokken medewerkers bestaan, ontstaan licentiekosten voor ongebruikte seats en blijven verouderde functierollen hangen. Met SCIM 2.0 (System for Cross-domain Identity Management) automatiseer je deze volledige levenscyclus vanuit de centrale Identity Provider.

## Ontwerpprincipes en afwegingen

Een goed SCIM-ontwerp hanteert het *single source of truth*-principe: het HR-systeem stuurt de centrale IdP aan, en de IdP synchroniseert via SCIM 2.0 een afgebakende set gebruikers en groepen (scope) naar elke SaaS-applicatie. Gebruik nooit synchronisatie van de hele directory naar elke applicatie, maar werk met applicatiespecifieke autorisatiegroepen.

| Provisioning-methode | Automatisering Joiner/Mover | Automatische Leaver (deprovisioning) | Geschikt voor |
| --- | --- | --- | --- |
| Handmatig beheer in SaaS-portaal | Nee (foutgevoelig) | Nee (hoog risico op spookaccounts) | Alleen kleine uitzonderingen (< 10 gebruikers) |
| Just-in-Time (JIT) via SAML/OIDC | Alleen aanmaak bij eerste login | Nee (account blijft actief na vertrek) | Laag-risico apps zonder betaalde seat-licenties |
| SCIM 2.0 (Push vanuit IdP) | Ja (volledig, inclusief rol/groep) | Ja (direct uitschakelen / licentie vrijgeven) | Alle zakelijke SaaS-applicaties (standaardkeuze) |
| Maatwerk API-connector / IGA | Ja (zeer flexibel) | Ja (inclusief complexe dataretentie) | Kernapplicaties zonder native SCIM 2.0 ondersteuning |

## Aanpak en sjabloon

Leg voor elke SaaS-koppeling vast welke attributen worden gemapt, hoe unieke gebruikers worden herkend (matching attribute) en wat het gewenste gedrag is bij uitdiensttreding (*soft delete* versus *hard delete*). Gebruik onderstaand ontwerpsjabloon bij elke nieuwe SaaS-onboarding.

```yaml
# Ontwerpsjabloon SCIM 2.0 Koppeling per SaaS-applicatie
scim_integration:
  application_name: "SaaS-ServiceDesk-Portaal"
  scim_endpoint_url: "https://scim.leverancier.voorbeeld/v2"
  authentication:
    method: "OAuth 2.0 Bearer (kortlevend) of periodiek geroteerd SCIM-token"
    token_rotation_days: 90
  scoping:
    mode: "assigned_users_and_groups_only"
    source_groups:
      - "APP-ServiceDesk-Gebruiker"
      - "APP-ServiceDesk-Behandelaar"
      - "APP-ServiceDesk-Beheerder"
  attribute_mapping:
    userName: "userPrincipalName"
    externalId: "objectId"          # Onveranderlijke sleutel (voorkomt breuk bij naamswijziging)
    name.givenName: "givenName"
    name.familyName: "surname"
    emails[primary]: "mail"
    department: "department"
    active: "accountEnabled"
  deprovisioning_behavior:
    on_group_removal: "soft_delete (active=false, licentie vrijgeven)"
    on_leaver_hr_event: "direct uitschakelen binnen 40 minuten"
    hard_delete_after_days: 90      # Conform bewaartermijn en audit-eisen
  safety_controls:
    accidental_deletion_threshold: 50  # Blokkeer bulk-verwijdering bij bronsysteemfout
```

## Voorbeeld

Een middelgroot bouw- en ingenieursbureau (650 medewerkers) gebruikt 14 zakelijke SaaS-applicaties, waaronder een projectportaal, CRM en HR-leeromgeving. Voorheen vergat de servicedesk regelmatig om vertrokken medewerkers in deze applicaties uit te schakelen, wat leidde tot 85 overbodige betaalde licenties en een auditbevinding.

```text output
Resultaat implementatie SCIM 2.0 op top-10 SaaS-applicaties:
- Koppeling: HR-systeem -> Entra ID -> SCIM 2.0 naar 10 SaaS-apps
- Koppelsleutel: onveranderlijke objectId (externalId) zodat huwelijksnaam-wijzigingen geen duplicaat-accounts maken
- Beveiliging: Accidental Deletion Prevention ingesteld op max 25 verwijderingen per cyclus
- Deprovisioning:
  1. Medewerker gaat uit dienst in HR -> IdP zet account op disabled
  2. Binnen 40 minuten stuurt SCIM PATCH active=false naar alle 10 SaaS-apps
  3. SaaS-licenties worden automatisch vrijgegeven; openstaande dossiers blijven 90 dagen bewaard voor overdracht

Meetbare opbrengst na 1 kwartaal:
- 0 actieve spookaccounts bij uitdiensttreding in de aangesloten SaaS-apps
- Besparing van EUR 18.400 per jaar aan ongebruikte SaaS-licenties
```

## Veelvoorkomende fouten

- **E-mailadres als enige onveranderlijke koppelsleutel gebruiken**: wanneer een medewerker van achternaam of domein verandert, herkent SCIM het bestaande account niet meer en ontstaat een duplicaataccount of een foutmelding.
- **Geen bescherming tegen bulk-verwijdering (Accidental Deletion Prevention) instellen**: een foutieve import uit het HR-systeem of een per ongeluk geleegde autorisatiegroep kan anders in één synchronisatiecyclus alle medewerkers uit alle SaaS-apps verwijderen.
- **Alleen SSO koppelen en denken dat JIT-provisioning voldoende is**: JIT maakt accounts wel aan, maar schakelt ze nooit uit bij uitdiensttreding of functiewijziging, waardoor oude rechten en betaalde licenties blijven staan.
- **Statische SCIM-beartokens zonder verloopdatum en eigenaar laten draaien**: gelekte SCIM-tokens geven volledige rechten om gebruikers en beheerdersrollen in de SaaS-applicatie aan te maken.

## Controle achteraf

- Test de volledige Joiner-, Mover- (afdelings- en rolwijziging) en Leaver-cyclus met een testaccount in een acceptatie- of pilotgroep en meet de doorlooptijd tot deprovisioning.
- Controleer of Accidental Deletion Prevention actief is en of foutmeldingen in de SCIM-synchronisatielogs automatisch een ticket of melding bij beheer genereren.
- Verifieer dat voor SaaS-applicaties die nog geen SCIM 2.0 ondersteunen een periodieke (kwartaal) gebruikers- en licentiecontrole is ingericht.
---
id: ontwerp-conditional-access-beleidsmatrix
title: Conditional Access beleidsmatrix ontwerpen voor gebruikers, apparaten, locaties en risico's
category: ontwerp
subcategory: Securityarchitectuur
description: Gestructureerde beleidsmatrix en persona-aanpak voor het ontwerpen, testen en onderhouden van overlappende Conditional Access-regels volgens Zero Trust.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, IAM, Cloud]
tags: [conditional-access, zero-trust, beleidsmatrix, mfa, apparaatcompliance, risicogebaseerd, persona, break-glass]
wp: [P2-K1-W1, P2-K2-W1]
related: [zero-trust-architectuur-ontwerp-principes, ontwerp-passwordless-fido2-whfb-migratieplan, ontwerp-just-in-time-privileged-access-ontwerp, ontwerp-identiteitsbeheer-hybride-entra-ad-keuzes]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Conditional Access (CA) vormt de centrale beleidsmotor (*Policy Decision Point*) binnen een Zero Trust-architectuur: elke toegangsaanvraag wordt realtime beoordeeld op identiteit, apparaatstatus, locatie, applicatiegevoeligheid en sessierisico. Zonder een heldere beleidsmatrix groeien CA-regels snel uit tot een onoverzichtelijke verzameling uitzonderingen die elkaar tegenwerken of gevaarlijke gaten openlaten.

## Ontwerpprincipes en afwegingen

Ontwerp Conditional Access niet per losse applicatie, maar vanuit **persona's** (Beheerders, Interne medewerkers, Externe gasten, Workload-identiteiten) en **beschermingsringen** (Basisbeveiliging, Apparaatvertrouwen, Risicobeperking, Data- en sessiebeveiliging). Omdat alle toepasselijke regels tegelijk gelden (logische EN), voorkom je conflicten door duidelijke naamgeving en minimale uitzonderingen.

| Beleidslaag | Signaal / Voorwaarde | Verplichte maatregel (Grant / Session) | Doelgroep |
| --- | --- | --- | --- |
| Laag 1: Fundament | Legacy-authenticatie (IMAP/POP/SMTP/Basic) | Altijd blokkeren | Alle gebruikers (excl. break-glass) |
| Laag 2: Identiteitssterkte | Alle cloud- en gekoppelde apps | Phishingbestendige MFA (admins) / MFA (overig) | Per persona gedifferentieerd |
| Laag 3: Apparaatvertrouwen | Toegang vanaf Windows, macOS, iOS, Android | Compliant apparaat (MDM) of App Protection (MAM) | Interne medewerkers en beheerders |
| Laag 4: Risico & Locatie | Hoog gebruikers-/aanmeldrisico of geblokkeerde landen | Blokkeren of wachtwoordreset + phishingbestendige MFA | Alle gebruikers en gasten |
| Laag 5: Sessiebeperking | Onbeheerd apparaat (gasten / webmail) | Alleen browsertoegang, downloaden blokkeren | Gasten en uitzonderingsgroepen |

## Aanpak en sjabloon

Werk met een gestandaardiseerde naamgevingsconventie (`CA<nummer>-<Persona>-<Laag>-<Actie>`) en rol elke nieuwe regel altijd eerst minimaal 14 dagen uit in *Report-Only* modus. Sluit uitsluitend een dedicated `Break-Glass`-groep uit van elk beleid en leg elke andere uitzondering tijdgebonden vast.

```text safe
Conditional Access Beleidsmatrix (ontwerpsjabloon)
Code   | Doelgroep      | Apps / Scope     | Voorwaarden             | Actie / Sessie
-------+----------------+------------------+-------------------------+----------------------------------
CA001  | Alle (ex BG)   | Alle apps        | Legacy auth clients     | Block
CA002  | Beheerders     | Alle apps        | Alle platforms          | Phishing-resistant MFA + Compliant PC
CA003  | Beheerders     | Admin portals    | Sessie                  | Sign-in frequency 4 uur, geen persistentie
CA004  | Medewerkers    | Alle apps        | Alle platforms          | MFA + Compliant device (of MAM mobiel)
CA005  | Medewerkers    | Alle apps        | Buiten toegestane landen| Block (uitzondering via reisgroep)
CA006  | Alle (ex BG)   | Alle apps        | Sign-in risk = Hoog     | Require Phishing-resistant MFA / Block
CA007  | Alle (ex BG)   | Alle apps        | User risk = Hoog        | Block tot herstel via servicedesk/TAP
CA008  | Gasten (B2B)   | M365 / SharePoint| Onbeheerd apparaat      | MFA + App Enforced Restrictions (no download)
CA009  | Workload IDs   | Alle apps        | Buiten bekende IP/VNet  | Block
```

## Voorbeeld

Een Nederlandse middelgrote gemeente (850 medewerkers, 120 externe adviseurs) vervangt 38 historische, overlappende CA-regels door een gestructureerde matrix van 11 regels. Medewerkers mogen alleen vanuit de EU werken; voor dienstreizen buiten de EU is een tijdgebonden uitzonderingsgroep gekoppeld aan een goedkeuringsproces.

```text output
Resultaat herontwerp Conditional Access (gemeente):
- Aantal regels teruggebracht van 38 naar 11 overzichtelijke persona-regels
- 14 dagen Report-Only gedraaid:
  * Ontdekt: 2 legacy-scanners gebruikten nog SMTP Basic Auth (gemigreerd naar interne relay)
  * Ontdekt: 14 iPads zonder MDM-compliance (opnieuw ingeschreven in Intune)
- Uitzonderingen:
  * 2 Break-Glass accounts (FIDO2 in kluis) uitgesloten van alle CA-regels
  * 0 permanente gebruikersuitzonderingen; reisuitzondering vervalt automatisch na 14 dagen
- Beheer: Beleidsmatrix staat als JSON-export in Git (Infrastructure-as-Code) met review bij elke wijziging
```

## Veelvoorkomende fouten

- **Break-glass accounts vergeten uit te sluiten van nieuw beleid**: één foutieve blokkeringsregel (bijvoorbeeld op locatie of compliance) sluit dan alle beheerders tegelijk buiten de tenant.
- **Permanente uitzonderingsgroepen zonder einddatum gebruiken**: "tijdelijke" uitzonderingen voor directieleden of lastige applicaties blijven jarenlang bestaan en vormen de zwakste schakel.
- **Geofencing verwarren met sterke beveiliging**: aanvallers gebruiken eenvoudig Nederlandse of Europese VPN-exitnodes; locatieblokkering is slechts een aanvullende laag, nooit een vervanging van phishingbestendige MFA en apparaatcompliance.
- **Regels direct op 'Aan' zetten zonder Report-Only analyse**: dit veroorzaakt directe verstoring voor zakelijke applicaties, serviceaccounts of mobiele gebruikers.

## Controle achteraf

- Controleer via de What-If-simulatie voor elke persona (beheerder, medewerker, gast, break-glass) of de juiste combinatie van regels wordt toegepast.
- Verifieer dat de Report-Only logs van de afgelopen 14 dagen geen onverwachte blokkades tonen voor legitieme bedrijfsprocessen.
- Controleer of elke uitzonderingsgroep een gedocumenteerde eigenaar, een geldige reden en een automatische vervaldatum heeft.
- Leg een geautomatiseerde back-up en wijzigingsdetectie (drift detection) vast voor alle Conditional Access-regels.
---
id: ontwerp-service-accounts-beheer-rotatiebeleid
title: Ontwerp- en beheerbeleid voor serviceaccounts (gMSA, dMSA, Managed Identity en wachtwoordrotatie)
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuur- en beheerbeleid voor het classificeren, afschermen en automatisch roteren van serviceaccounts in hybride Active Directory- en cloudomgevingen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, IAM, Windows, Linux]
tags: [serviceaccount, gmsa, dmsa, managed-identity, kerberoasting, wachtwoordrotatie, active-directory, pam, least-privilege]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-machine-identities-workload-identity, applicatiegeheimen-lifecycle-architectuur, ontwerp-identiteitsbeheer-hybride-entra-ad-keuzes, ontwerp-just-in-time-privileged-access-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele gebruikersaccounts die als serviceaccount worden ingezet hebben vaak een wachtwoord dat nooit verloopt, zijn lid van te ruime beheergroepen en zijn direct kwetsbaar voor aanvallen zoals Kerberoasting. Met een strak ontwerp- en rotatiebeleid schakel je zoveel mogelijk over op door het platform beheerde serviceaccounts (gMSA, dMSA, Managed Identity) en borg je automatische rotatie voor onvermijdelijke legacy-accounts.

## Ontwerpprincipes en afwegingen

Kies het type serviceaccount altijd volgens een strikte voorkeurshiërarchie waarbij menselijke kennis van het wachtwoord volledig wordt geëlimineerd. Scheid serviceaccounts bovendien in eigen Organizational Units (OU's), blokkeer interactief inloggen (`Deny log on locally` en `Deny log on through Remote Desktop Services`) en geef elk serviceaccount een unieke, enkelvoudige functie.

| Type serviceaccount | Platform | Wachtwoordbeheer | Weerbaarheid tegen Kerberoasting / diefstal |
| --- | --- | --- | --- |
| Managed Identity / Workload Identity | Cloud (Azure/AWS/GCP) & hybride (Arc) | Geen wachtwoord (kortlevende tokens) | Zeer hoog (geen statisch geheim) |
| Delegated Managed Service Account (dMSA) | Windows Server 2025+ Active Directory | Volledig automatisch, apparaatgebonden sleutel | Zeer hoog (vervangt legacy-accounts zonder herconfiguratie) |
| Group Managed Service Account (gMSA) | Windows Active Directory (2012 R2+) | Automatische rotatie (standaard 30 dagen, 240-byte) | Hoog (gebonden aan toegestane computeraccounts) |
| PAM-beheerd standaard serviceaccount | Legacy apps / Linux / netwerkapparatuur | Automatische rotatie via PAM-kluis (bijv. 30-90 dagen) | Gemiddeld (afhankelijk van PAM-beveiliging en AES-only) |

## Aanpak en sjabloon

Inventariseer eerst alle bestaande serviceaccounts inclusief hun SPN's (Service Principal Names), afhankelijkheden en eigenaren. Stel daarna onderstaand beleid verplicht voor alle nieuwe aanvragen en migreer bestaande accounts in golven.

```text safe
Ontwerp- en Beheerbeleid Serviceaccounts
1. Voorkeurshiërarchie bij nieuwe aanvragen:
   Rang 1: Cloud Managed Identity / OIDC Workload Identity
   Rang 2: dMSA of gMSA (Windows on-premises services, IIS, SQL, scheduled tasks)
   Rang 3: PAM-beheerd account met automatische rotatie (alleen bij aantoonbare legacy-eis)
   Verboden: Handmatig beheerde serviceaccounts zonder verloopdatum

2. Naamgeving en plaatsing (Active Directory):
   - Naamgeving : svc-<omgeving>-<applicatie>-<functie> (bijv. svc-prd-erp-sql)
   - OU-structuur: OU=ServiceAccounts,OU=Tier1 (strikt gescheiden per Tier)
   - Eigenaarschap: Verplicht velden 'ManagedBy' (team) en 'Description' (CMDB-CI)

3. Hardening en Kerberos-instellingen:
   - Blokkeer interactieve login (GPO: Deny log on locally, Deny RDP)
   - Forceer uitsluitend Kerberos AES256-encryptie (schakel RC4 uit)
   - Gebruik nooit Domain Admin of lokale Admin tenzij aantoonbaar onvermijdelijk
   - Beperk aanmelding (LogonWorkstations / PrincipalsAllowedToRetrieveManagedPassword) tot exacte servers

4. Rotatie en Lifecycle:
   - PAM-accounts: automatische rotatie elke 60 dagen + directe rotatie bij vertrek beheerder
   - Halfjaarlijkse review: ongebruikte serviceaccounts (> 90 dagen inactief) uitschakelen
```

## Voorbeeld

Een Nederlandse ziekenhuisorganisatie inventariseert 240 historische serviceaccounts in Active Directory. Daarvan bleken er 19 lid van Domain Admins en hadden 68 accounts een SPN met zwakke RC4-encryptie en wachtwoorden ouder dan 5 jaar.

```text output
Saneringsplan en resultaat serviceaccounts (ziekenhuis):
- 145 Windows-services (IIS, SQL, geplande taken):
  Gemigreerd naar gMSA met strikte PrincipalsAllowedToRetrieveManagedPassword per servercluster
- 32 Cloud- en hybride koppelingen:
  Gemigreerd naar Azure Managed Identity / Arc-enabled Managed Identity
- 41 Legacy medische apparatuur- en Linux-accounts:
  Ondergebracht in PAM-kluis met 28-karakter random wachtwoorden, AES256-only en 60-daagse rotatie
- 22 Ongebruikte accounts (> 180 dagen geen aanmelding):
  Uitgeschakeld na 30 dagen monitoring en daarna verwijderd

Veiligheidswinst:
- Aantal serviceaccounts in Domain Admins: van 19 naar 0
- Kerberoasting-risico op kritieke services geëlimineerd door 240-byte gMSA-wachtwoorden en AES256
```

## Veelvoorkomende fouten

- **Eén generiek serviceaccount hergebruiken voor meerdere applicaties**: bij wachtwoordrotatie of een incident op één server vallen meerdere kritieke bedrijfssystemen tegelijk uit.
- **RC4-encryptie actief laten voor accounts met een SPN**: aanvallers kunnen offline Kerberoasting-aanvallen uitvoeren op RC4-tickets met veel hogere kraaksnelheid dan bij AES256.
- **Serviceaccounts direct lid maken van Domain Admins om installatieproblemen te omzeilen**: dit maakt elke gehackte applicatieserver direct een opstap naar volledige domeinovername.
- **Geen afhankelijkheidsregistratie bijhouden vóór rotatie**: een automatische wachtwoordrotatie op een legacy-account zonder gekoppelde service-restart of configuratie-update veroorzaakt onverwachte productie-uitval.

## Controle achteraf

- Controleer of geen enkel serviceaccount lid is van bevoorrechte Tier-0 groepen (Domain Admins, Enterprise Admins, Schema Admins) en of interactief inloggen via GPO is geblokkeerd.
- Voer een controle uit op alle accounts met een SPN om te verifiëren dat uitsluitend gMSA/dMSA of AES256-hardened PAM-accounts voorkomen.
- Test een geplande wachtwoordrotatie van een PAM-beheerd serviceaccount in de acceptatieomgeving om te bevestigen dat afhankelijke services automatisch blijven draaien.
---
id: ontwerp-segregation-of-duties-vier-ogen
title: Functiescheiding (Segregation of Duties) en vier-ogenprincipe technisch verankeren in IAM
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om functiescheiding (SoD) en het vier-ogenprincipe technisch af te dwingen in rollenmodellen, CI/CD-pipelines en financiële of beheerprocessen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, IAM, Security]
tags: [sod, functiescheiding, vier-ogenprincipe, rbac, compliance, audit, governance, goedkeuring, risico]
wp: [P2-K1-W1, B1-K3-W1]
related: [identity-access-management-ontwerp-rbac-abac, ontwerp-just-in-time-privileged-access-ontwerp, ontwerp-iam-joiner-mover-leaver-automatisering, ontwerp-gebruikersbeheer-lifecycle-hr-koppeling]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Functiescheiding (*Segregation of Duties*, SoD) voorkomt dat één enkele medewerker of beheerder zowel een gevoelige handeling kan initiëren als zelf kan goedkeuren, uitvoeren of verdoezelen. In veel organisaties staat functiescheiding alleen op papier in beleidsdocumenten, maar ontbreekt de technische handhaving. Door SoD en het vier-ogenprincipe direct in IAM, ITSM en CI/CD te verankeren verklein je het risico op fraude, sabotage en kostbare fouten.

## Ontwerpprincipes en afwegingen

Functiescheiding kent twee hoofdsmaken: **preventieve SoD** (het systeem blokkeert conflicterende rollen of zelfgoedkeuring vooraf) en **detectieve SoD** (het systeem meldt een conflict achteraf voor onafhankelijke controle). Preventieve handhaving heeft altijd de voorkeur; detectieve controle gebruik je alleen als kleine teamomvang volledige scheiding onmogelijk maakt.

| Risicodomein | Conflicterende rollen / taken | Preventieve technische maatregel | Compenserende maatregel (bij klein team) |
| --- | --- | --- | --- |
| Financieel / ERP | Crediteur aanmaken + Betaling goedkeuren | SoD-conflictmatrix in IAM/ERP blokkeert dubbele rol | Wekelijkse onafhankelijke audit van alle wijzigingen |
| Software & IaC | Code schrijven + Productie-deployment goedkeuren | Branch protection + verplichte 2e reviewer in Git/CI-CD | Geautomatiseerde deployment-audit naar teamleider |
| IAM & Beheer | Gebruikersrechten toekennen + Auditlogs beheren | Aparte Security Audit-rol; immutable SIEM-opslag | Logs schrijven naar apart beveiligd audit-account |
| Back-up & Opslag | Productiebeheer + Back-ups definitief verwijderen | Immutable backups + Multi-Person Authorization (MPA) | Off-site air-gapped kopie onder apart beheer |

## Aanpak en sjabloon

Breng eerst de 5 tot 10 meest kritieke bedrijfs- en IT-processen in kaart (vaak financieel, HR, identiteitsbeheer, productie-deployments en back-upbeheer). Definieer per proces een **SoD-conflictmatrix** en vertaal elke regel naar een technische blokkade in het IAM-systeem of de doelapplicatie.

```text safe
Ontwerpsjabloon SoD-Conflictmatrix en Technische Handhaving
Conflict-ID | Rol A (Initiëren/Uitvoeren) | Rol B (Goedkeuren/Controleren) | Handhaving
------------+-----------------------------+--------------------------------+----------------------------------
SOD-001     | ERP-Crediteurenbeheer       | ERP-Betaalautorisatie          | Preventief: IAM blokkeert toekenning
SOD-002     | Git-Developer-Write         | Prod-Release-Approver          | Preventief: Branch/Env-bescherming
SOD-003     | IAM-Role-Administrator      | SIEM-Log-Administrator         | Preventief: Aparte tenant/subscription
SOD-004     | Backup-Operator             | Backup-Delete-Approver         | Preventief: Multi-Person Authorization
SOD-005     | HR-Medewerker-Aanmaken      | Payroll-Uitbetaling            | Preventief: Rolconflict in HR/IGA

Uitzonderingsprocedure (alleen bij aantoonbare noodzaak):
- Maximale looptijd uitzondering : 30 dagen (automatische vervaldatum)
- Goedkeuring vereist van        : Proceseigenaar + Security Officer / Controller
- Verplichte compensatie         : 100% achterafcontrole op uitgevoerde transacties
```

## Voorbeeld

Een middelgrote Nederlandse woningcorporatie (220 medewerkers) krijgt bij de jaarlijkse accountantscontrole een opmerking omdat twee applicatiebeheerders zowel leveranciers kunnen aanmaken in het ERP-systeem als facturen kunnen fiatteren, en omdat systeembeheerders zelf back-upretentie kunnen verlagen.

```text output
Technische implementatie functiescheiding (woningcorporatie):
1. ERP-rollen in IAM (IGA-koppeling):
   - Conflictregel SOD-001 ingesteld: lidmaatschap van 'ERP-Crediteuren' sluit 'ERP-Fiatteur' automatisch uit
   - Bij functiewijziging (Mover) vervalt oude rol automatisch voordat nieuwe rol wordt geactiveerd

2. Back-upbeveiliging (Ransomware-weerbaarheid):
   - Multi-Person Authorization (vier-ogenprincipe) ingeschakeld op back-upplatform
   - Verwijderen van back-ups of verkorten van retentie vereist goedkeuring door een tweede aangewezen beheerder

3. Logging en Audit:
   - SIEM-logs worden doorgestuurd naar een aparte, read-only Audit-omgeving buiten bereik van systeembeheerders

Resultaat bij heraudit:
- 0 ongeautoriseerde rolcombinaties gevonden; accountantsverklaring zonder IT-bevindingen afgegeven
```

## Veelvoorkomende fouten

- **Functiescheiding alleen op functietitel baseren in plaats van op technische rechten**: als een medewerker via een vergeten secundaire groep of directe applicatierol alsnog beide rechten heeft, faalt de controle.
- **Role creep bij interne functiewijzigingen (Movers) negeren**: medewerkers die van afdeling wisselen houden vaak hun oude rechten erbij, waardoor ongemerkt SoD-conflicten ontstaan.
- **Systeembeheerders uitsluiten van functiescheiding**: een beheerder die zowel een tijdelijk financieel account kan aanmaken als de auditlogs kan wissen, omzeilt elke applicatieve functiescheiding.
- **Te veel fijne conflictregels definiëren bij de start**: honderden theoretische conflicten leiden tot goedkeuringsmoeheid en schaduwprocessen; begin met de 5 tot 10 hoog-risicoconflicten.

## Controle achteraf

- Test voor elke gedefinieerde conflictregel (SOD-001 t/m SOD-005) of het IAM-systeem of de applicatie een gecombineerde aanvraag daadwerkelijk blokkeert.
- Controleer of bij interne functiewijzigingen oude rechten automatisch worden ingetrokken en periodieke Access Reviews (minimaal halfjaarlijks) actief zijn.
- Verifieer dat auditlogs over goedkeuringen en uitzonderingen onwijzigbaar (immutable) worden opgeslagen en niet door uitvoerende beheerders kunnen worden verwijderd.
---
id: ontwerp-directory-consolidatie-fusie-overname
title: Identiteits- en Active Directory-consolidatie ontwerpen bij een fusie of overname
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurkeuzes en gefaseerd migratieontwerp om Active Directory-domeinen en cloudtenants veilig samen te voegen of te koppelen bij een fusie of overname.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, IAM, Cloud, Infrastructuur]
tags: [fusie, overname, consolidatie, active-directory, entra-id, tenant-migratie, co-existentie, sid-history, security-assessment]
wp: [P2-K1-W1, P2-K2-W1]
related: [entra-tenantlandschap-keuze-ontwerpen, ontwerp-identiteitsbeheer-hybride-entra-ad-keuzes, ontwerp-iam-joiner-mover-leaver-automatisering, zero-trust-architectuur-ontwerp-principes]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een fusie of overname (M&A) moeten medewerkers uit twee verschillende organisaties snel samenwerken, mailen en applicaties delen zonder de veiligheid in gevaar te brengen. Een overhaaste domeinkoppeling (*forest trust*) kan echter onbedoeld een gecompromitteerde omgeving verbinden met het eigen kernnetwerk. Een goed consolidatieontwerp kiest bewust tussen tijdelijke co-existentie, gefaseerde tenant- en AD-migratie of een nieuw *greenfield*-doellandschap.

## Ontwerpprincipes en afwegingen

Voer **altijd** eerst een technische security-assessment (compromise assessment) uit voordat je netwerken, AD-forests of cloudtenants aan elkaar koppelt. Kies daarna het integratiemodel op basis van de bedrijfsstrategie: blijft het overgenomen bedrijf zelfstandig opereren of wordt het volledig geïntegreerd?

| Integratiemodel | Beschrijving | Voordeel | Belangrijkste risico |
| --- | --- | --- | --- |
| Multi-tenant samenwerking (B2B / Cross-tenant sync) | Tenants blijven apart; gebruikers en agenda's worden gedeeld | Snel live (weken), lage migratiekosten, goede isolatie | Dubbel beheer en beperkingen in gezamenlijke apps |
| Tenant-naar-tenant migratie (Lift & Shift) | Overgenomen tenant/AD migreert naar bestaande doeltenant | Eén uniforme organisatie, één licentie- en beheermodel | Complexe mailbox-, Teams-, SharePoint- en UPN-migratie |
| Greenfield consolidatie | Beide organisaties migreren naar een schone, nieuwe tenant/AD | Geen historische schuld (legacy GPO's, oude rechten) | Hogere doorlooptijd en impact voor beide organisaties |
| AD Forest Trust (tijdelijk) | Tweerichtings- of eenrichtingsvertrouwen tussen twee AD's | Directe toegang tot on-premises file shares en apps | Groot lateraal veiligheidsrisico zonder SID-filtering |

## Aanpak en sjabloon

Splits het consolidatieontwerp op in vijf heldere fasen: veiligheidsonderzoek, snelle samenwerking (Dag 1), doelarchitectuur, gefaseerde migratie in golven en opruimen van tijdelijke koppelingen.

```text safe
Ontwerpsjabloon Identiteits- en Directory-consolidatie (M&A)
Fase 1 - Due Diligence & Security Baseline (vóór koppeling):
- Voer AD- en Entra-securityassessment uit op beide omgevingen (Tier-0, kwetsbare accounts, EDR)
- Inventariseer overlappende IP-reeksen, UPN-domeinen, groepsnamen en SaaS-koppelingen
- Bepaal doelmodel: Multi-tenant co-existentie vs. Volledige consolidatie

Fase 2 - Dag-1 Samenwerking (Co-existentie zonder hoog risico):
- Richt Cross-Tenant Synchronization / B2B Collaboration in (agenda's, Teams, SharePoint)
- Vermijd tweerichtings AD Forest Trust; gebruik bij noodzaak eenrichtingstrust met SID-filtering en Selective Authentication

Fase 3 - Doelontwerp identiteit en naamgeving:
- Standaardiseer UPN en e-mailformaat (bijv. voornaam.achternaam@nieuwedomein.nl)
- Definieer nieuwe RBAC-structuur (migreer geen vervuilde historische groepen)
- Ontwerp werkplekmigratie (bij voorkeur Autopilot / MDM herinrichting in plaats van in-place profielmigratie)

Fase 4 - Gefaseerde migratie per golf (Waves):
- Pilotgroep (IT + key-users) -> Afdelingsgolven (50-100 gebruikers per weekend)
- Migreer per golf: Identiteit + Licentie -> Mailbox/OneDrive -> Werkplek -> Applicatietoegang

Fase 5 - Decommissioning (Afsluiting):
- Verwijder tijdelijke trusts, SIDHistory-attributen en migratietools/serviceaccounts
- Ontmantel oude domeincontrollers en oude cloudtenant na afloop van bewaartermijnen
```

## Voorbeeld

Een Nederlandse logistieke dienstverlener (600 medewerkers, moderne Entra ID-omgeving) neemt een regionale vervoerder over (180 medewerkers, verouderde on-premises Active Directory met Exchange). De directie wil binnen twee weken kunnen samenwerken en binnen zes maanden volledig op één platform draaien.

```text output
Consolidatie-ontwerp overname (logistieke sector):
- Week 1-2 (Security & Dag 1):
  * Security-scan op overgenomen AD: 14 inactieve admin-accounts verwijderd, EDR uitgerold op alle endpoints
  * Geen AD Forest Trust opgezet; in plaats daarvan Cross-Tenant Sync voor adresboek, agenda en Teams-chat
- Maand 2-5 (Gefaseerde consolidatie naar bestaande doeltenant):
  * 180 medewerkers geprovisioneerd in doeltenant op basis van samengevoegd HR-systeem
  * Domeinnaam overgenomen bedrijf toegevoegd aan doeltenant tijdens cutover-weekend
  * Mailboxen en SharePoint-data gemigreerd via geautomatiseerde migratietool in 3 golven van 60 gebruikers
  * Werkplekken via Windows Autopilot opnieuw ingericht (schone MDM-compliance)
- Maand 6 (Opruimen):
  * Oude on-premises AD en Exchange uitgeschakeld; tijdelijke migratie-accounts verwijderd
```

## Veelvoorkomende fouten

- **Direct een tweerichtings AD Forest Trust aanleggen zonder security-audit**: als de overgenomen omgeving al gecompromitteerd is (bijvoorbeeld door een slapende ransomware-aanvaller), verspreidt de aanval zich direct naar het moederbedrijf.
- **SIDHistory laten staan na een AD-migratie**: `sIDHistory` is handig tijdens een overgangsfase voor bestandstoegang, maar geeft aanvallers later een verborgen pad naar beheerrechten als het niet wordt opgeschoond.
- **Verouderde groepsstructuren en werkplekprofielen één-op-één overzetten**: hiermee importeer je jarenlange autorisatievervuiling en instabiele profielen in de nieuwe omgeving.
- **SaaS-applicaties en externe koppelingen (SCIM, SAML, API-sleutels) vergeten in de cutover**: na het verhuizen van een e-maildomein of UPN werken SSO-koppelingen en MFA-registraties van gebruikers niet meer als ze niet vooraf zijn meegenomen.

## Controle achteraf

- Controleer of de security-assessment van de overgenomen omgeving formeel is afgerond en eventuele kritieke bevindingen zijn opgelost vóórdat netwerk- of identiteitskoppelingen zijn geactiveerd.
- Verifieer na elke migratiegolf of e-mailroutering, Teams/SharePoint-toegang, SSO naar kritieke SaaS-apps en MFA-registratie foutloos werken.
- Bevestig na afronding van het project dat alle tijdelijke trusts, `sIDHistory`-waarden en migratie-serviceaccounts zijn verwijderd en gedocumenteerd.
