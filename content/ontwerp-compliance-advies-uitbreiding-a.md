---
id: iso27001-bio-informatiebeveiliging-basis-ontwerp
title: ISO 27001 en BIO vertalen naar technisch IT-ontwerp
category: ontwerp
subcategory: compliance
description: Vertaalt beveiligingseisen uit ISO/IEC 27001 en de Baseline Informatiebeveiliging Overheid (BIO) naar concrete technische maatregelen en een Verklaring van Toepasselijkheid.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 27001, BIO, ISMS, Active Directory, Microsoft Entra ID]
tags: [iso27001, bio, informatiebeveiliging, isms, bbn, vvt, compliance, security-by-design, logging, toegangscontrole, encryptie, ontwerp]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer, backup-herstelprocedure, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: NEN ISO/IEC 27001 & BIO Overheid | https://www.informatiebeveiligingsdienst.nl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit kader wanneer je een nieuw IT-systeem, netwerk of clouddienst ontwerpt en moet aantonen dat de architectuur voldoet aan **ISO/IEC 27001:2022** of de **Baseline Informatiebeveiliging Overheid (BIO)**. In plaats van achteraf controles toe te voegen, vertaal je normenkaders vooraf naar technische ontwerpkeuzes op basis van **BIV-classificatie** (Beschikbaarheid, Integriteit, Vertrouwelijkheid).

## Van norm naar technische maatregel

Een **ISMS** (Information Security Management System) eist dat je risico's afdekt met beheersmaatregelen uit **Annex A** (93 controls verdeeld over Organisatorisch, Mensen, Fysiek en Technologisch). Binnen de Nederlandse overheid koppelt de BIO hier een **Basisbeveiligingsniveau (BBN1, BBN2 of BBN3)** aan via een BIV-score van 1 tot 3.

| ISO 27001:2022 Control | Thema | Technische vertaling in het IT-ontwerp | Bewijslast (Audit-artifact) |
| :--- | :--- | :--- | :--- |
| **A.5.15 / A.8.2** | Toegangsbeheer & Privileged Access | RBAC via securitygroepen, aparte `adm-` accounts, PIM/JIT-toegang en verplichte MFA. | Groepsexport Entra ID / AD, Conditional Access-beleid. |
| **A.8.9** | Configuratiebeheer | Hardening volgens CIS Benchmarks via GPO, Intune of Ansible; drift-detectie actief. | Baseline-rapportage, GPO/Intune export. |
| **A.8.13** | Informatieback-up | 3-2-1-1-0 back-upstrategie met immutable opslag en periodieke restore-test. | Back-upontwerp en getekend hersteltestrapport. |
| **A.8.15 / A.8.16** | Logging en monitoring | Centrale SIEM/syslog-opslag (NTP-gesynchroniseerd), alerting op mislukte logins en rechtenwijzigingen. | Logretentieconfiguratie en SIEM-use-cases. |
| **A.8.20 / A.8.22** | Netwerkbeveiliging & segmentatie | Scheiding in VLAN's (management, servers, clients, DMZ) met default-deny firewallregels. | Firewall-rulebase en VLAN/subnetplan. |
| **A.8.24** | Gebruik van cryptografie | TLS 1.2/1.3 voor data-in-transit, BitLocker/LUKS of AES-256 voor data-at-rest. | Certificaatbeheerplan en encryptiestatusrapport. |

> [!VERIFIEER] Controleer voor overheidsopdrachten altijd of de organisatie nog toetst tegen BIO 1.04 (gebaseerd op ISO 27001:2017) of al werkt met BIO2 (gebaseerd op ISO 27001:2022 en de NIS2/Cyberbeveiligingswet). De nummering van Annex A-controls verschilt tussen beide versies.

### Sjabloon: Technische eisenmatrix en VvT-koppeling

Neem onderstaande YAML-structuur op in je technisch ontwerpdocument of architectuurrepository om per component vast te leggen welke beveiligingseis hoe wordt ingevuld:

```yaml safe
# Bestand: security-controls-matrix.yaml
systeem: "Klantportaal & Backend"
omgeving: "contoso.local / Azure West Europe"
biv_classificatie:
  beschikbaarheid: 2
  integriteit: 3
  vertrouwelijkheid: 3
  vastgesteld_bbn: "BBN2"

technische_maatregelen:
  - control: "A.8.2"
    eis: "Beheertoegang alleen via bastion/jumpserver met phishing-resistente MFA"
    implementatie: "SRV-JMP-01 (10.20.99.10) bereikbaar via FIDO2 + RBAC groep GRP-Tier0-Admins"
    verificatie: "Maandelijkse controle lidmaatschap Tier-0 groepen"
  - control: "A.8.15"
    eis: "Beveiligingslogs minimaal 180 dagen onwijzigbaar bewaren"
    implementatie: "Windows Event Forwarding vanaf SRV-APP-01 naar SRV-SIEM-01 (10.20.99.25)"
    verificatie: "Dagelijkse heartbeat-check op log-ingestie"
  - control: "A.8.24"
    eis: "Volledige schijfversleuteling en minimaal TLS 1.2"
    implementatie: "BitLocker met TPM+PIN op servers; TLS 1.0/1.1 uitgeschakeld in schannel"
    verificatie: "Kwaliteitsscan met testssl of interne vulnerability scanner"
```

## Voorbeeld

Tijdens de ontwerpfase van applicatieserver `SRV-APP-01.contoso.local` (`10.20.10.15`) wordt een BIV-classificatie van **B=2, I=2, V=3** vastgesteld vanwege klantgegevens. Hiermee geldt **BBN2**. Onderstaande controle op een referentie-image laat zien hoe je basismaatregelen voor een audit technisch toetst:

```powershell safe
# Controleer schijfversleuteling, audit-logging en NTP-synchronisatie op Windows Server
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, VolumeStatus, EncryptionMethod
auditpol /get /category:"Logon/Logoff","Account Management"
w32tm /query /status | Select-String "Source|Stratum"
```

Verwachte uitvoer op een correct geharde referentieserver:

```text output
MountPoint VolumeStatus    EncryptionMethod
---------- ------------    ----------------
C:         FullyEncrypted  XtsAes256

System audit policy
Category/Subcategory                      Setting
Logon/Logoff
  Logon                                   Success and Failure
  Special Logon                           Success
Account Management
  User Account Management                 Success and Failure
  Security Group Management               Success and Failure

Stratum: 2 (secondary reference - syncd by (S)NTP)
Source: DC-01.contoso.local
```

## Veelvoorkomende fouten

- **Maatregelen kiezen zonder BIV- of risicoanalyse:** dure BBN3-maatregelen (zoals HSM's of air-gapped netwerken) toepassen op een systeem met lage classificatie, of andersom kritieke databases op standaardinstellingen laten draaien.
- **Geen koppeling met de Verklaring van Toepasselijkheid (VvT):** een control in het ontwerp als "niet van toepassing" negeren zonder gedocumenteerde risicoverantwoording van de systeemeigenaar.
- **Logging aanzetten zonder tijdssynchronisatie of retentiebeleid:** zonder betrouwbare NTP-bron zijn logregels van `SRV-APP-01` en de firewall niet te correleren bij een incidentonderzoek.
- **Techniek verwarren met volledig bewijs:** alleen BitLocker of MFA inschakelen is onvoldoende voor ISO 27001; er moet ook een periodieke controleprocedure en wijzigingsregistratie zijn.

## Controle achteraf

Loop vóór oplevering van het technisch ontwerp deze punten na met de Security Officer of CISO:

1. Is de **BIV-score** formeel vastgesteld door de proces- of gegevenseigenaar (niet alleen door IT)?
2. Heeft elke toepasselijke control uit Annex A een concrete technische maatregel, eigenaar en meetbare verificatiestap?
3. Zijn uitzonderingen of restrisico's vastgelegd in het risicoregister en ondertekend door het management?
---
id: dpia-gegevensbeschermingseffectbeoordeling-it
title: DPIA uitvoeren voor nieuwe IT-systemen en migraties
category: ontwerp
subcategory: compliance
description: Praktisch stappenplan en sjabloon voor de technische inbreng bij een Data Protection Impact Assessment (DPIA) volgens artikel 35 AVG.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [AVG, GDPR, Encryptie, RBAC, Cloud]
tags: [dpia, avg, gdpr, gegevensbeschermingseffectbeoordeling, privacy-by-design, privacy-by-default, verwerkersovereenkomst, dataminimalisatie, pseudonimisering, autoriteit-persoonsgegevens, compliance]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [avg-gdpr-privacy-voor-it-beheer, iso27001-bio-informatiebeveiliging-basis-ontwerp, technische-risicoanalyse, migratieplan-opstellen]
status: general
errorcodes: []
source: Autoriteit Persoonsgegevens - DPIA | https://www.autoriteitpersoonsgegevens.nl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze leidraad wanneer je betrokken bent bij de aanschaf, bouw of cloudmigratie van een IT-systeem waarmee persoonsgegevens worden verwerkt met een **hoog privacyrisico**. Hoewel de verwerkingsverantwoordelijke en de **Functionaris Gegevensbescherming (FG)** juridisch toetsen, levert de IT-specialist de cruciale technische feiten voor **Artikel 35 AVG**: datastromen, opslaglocaties, bewaartermijnen, versleuteling en toegangsbeheer.

## Wanneer is een DPIA verplicht en wat levert IT aan?

De Autoriteit Persoonsgegevens hanteert als vuistregel dat een DPIA verplicht is zodra een verwerking aan **twee of meer van de negen Europese criteria** voldoet (zoals grootschalige verwerking, bijzondere persoonsgegevens, systematische monitoring van werknemers, of koppeling van databases).

| DPIA-onderdeel | Vraag vanuit Privacy / FG | Technische uitwerking door IT-beheer / ontwerp |
| :--- | :--- | :--- |
| **Systeem- en datastroom** | Waar staan en reizen de gegevens? | Datastroomdiagram, hostingregio (bijv. EU/EER), subverwerkers, API-koppelingen en back-uplocaties. |
| **Privacy by Default** | Staan instellingen standaard zo veilig mogelijk? | Minimale rechten bij aanmaken account, geen publieke deellinks, telemetrie beperkt tot noodzakelijk niveau. |
| **Dataminimalisatie & retentie** | Hoe voorkomen we oneindige opslag? | Geautomatiseerde opschoonscripts, lifecycle-policies op object storage en logrotatie na X dagen. |
| **Beveiliging van verwerking** | Hoe beschermen we data tegen lekken (Art. 32)? | Encryptie at-rest/in-transit, sleutelbeheer (KMS/Key Vault), RBAC, MFA en database-auditing. |
| **Rechten van betrokkenen** | Kunnen we gegevens exporteren of wissen? | Technische mogelijkheid tot hard-delete of anonimisering in productie én verloop uit back-upcyclus. |

> [!VERIFIEER] Controleer bij cloud- en SaaS-leveranciers niet alleen de primaire datacenterregio, maar ook waar supportmedewerkers, CDN-nodes en diagnostische AI/telemetriediensten data verwerken. Doorgifte buiten de EER vereist aanvullende waarborgen zoals Standard Contractual Clauses (SCC's) of een adequaatheidsbesluit.

### Sjabloon: Technische DPIA-bijlage voor IT-ontwerp

Vul onderstaand tekstsjabloon in als technische input voor het DPIA-dossier voordat een systeem in productie gaat:

```text safe
TECHNISCHE BIJLAGE DPIA - PROJECT: [Naam systeem / migratie]
Datum: 2026-12-01 | Auteur: IT Infrastructure | Omgeving: contoso.local

1. VERWERKINGSOMGEVING & DATASTROMEN
- Applicatieserver : SRV-HR-01.contoso.local (10.20.30.10, VLAN 30 Intern)
- Databaseserver   : SRV-SQL-02.contoso.local (10.20.40.12, VLAN 40 Data)
- Externe koppeling: SaaS Salarisportaal via HTTPS/TLS 1.3 (IP-allowlist 198.51.100.24)
- Opslaglocatie    : Primair on-premises NL; off-site back-up in Azure West Europe (NL)

2. CATEGORIEEN TECHNISCHE GEGEVENS & LOGGING
- Opgeslagen velden: Personeelsnummer, naam, BSN (versleuteld op kolomniveau), IBAN
- Applicatielogs   : Bevat alleen user-ID en tijdstip; GEEN BSN of wachtwoorden in tekstlogs
- Bewaartermijn DB : Automatische purge-job 7 jaar na uitdiensttreding (wettelijke plicht)
- Bewaartermijn Log: 180 dagen op SRV-SIEM-01, daarna automatische overschrijving

3. MAATREGELEN PRIVACY BY DESIGN & RISICOREDUCTIE
- Risico R1: Onbevoegde inzage door systeembeheerders in salaris- en BSN-velden.
  Maatregel: Always Encrypted / kolomversleuteling; DBA's hebben geen toegang tot de sleutel
             in de Key Vault, alleen de HR-applicatieservice-identity.
- Risico R2: Datalek via gestolen back-up of testomgeving.
  Maatregel: Back-ups AES-256 versleuteld; acceptatieomgeving (ACC) gebruikt uitsluitend
             synthetische testdata (geen kopie van productiedatabase!).
```

## Voorbeeld

Bij een DPIA voor de vervanging van het HR-systeem op `SRV-SQL-02.contoso.local` moet je aantonen welke tabellen mogelijk onversleutelde persoonsgegevens bevatten en of kopieën naar de testserver geanonimiseerd zijn. Met onderstaande SQL-query inventariseer je kolommen met gevoelige naamgeving in het schema:

```sql safe
-- Inventariseer kolommen met mogelijk gevoelige persoonsgegevens en hun encryptiestatus
SELECT 
    t.name AS TabelNaam,
    c.name AS KolomNaam,
    ty.name AS DataType,
    CASE WHEN c.encryption_type IS NULL THEN 'NIET_VERSLEUTELD'
         ELSE c.encryption_type_desc END AS KolomEncryptie
FROM sys.columns c
JOIN sys.tables t ON c.object_id = t.object_id
JOIN sys.types ty ON c.user_type_id = ty.user_type_id
WHERE c.name LIKE '%bsn%' OR c.name LIKE '%iban%' OR c.name LIKE '%email%' OR c.name LIKE '%geboorte%'
ORDER BY t.name, c.name;
```

Voorbeelduitvoer voor opname in het DPIA-rapport:

```text output
TabelNaam    KolomNaam       DataType   KolomEncryptie
-----------  --------------  ---------  ----------------
Medewerkers  BSN             nvarchar   DETERMINISTIC
Medewerkers  EmailZakelijk   nvarchar   NIET_VERSLEUTELD
Medewerkers  Geboortedatum   date       NIET_VERSLEUTELD
Medewerkers  IBAN            nvarchar   RANDOMIZED
```

Uit deze controle blijkt dat `BSN` en `IBAN` op kolomniveau versleuteld zijn en dat `Geboortedatum` nog via database- en schijfversleuteling (TDE) plus strikte RBAC wordt afgeschermd.

## Veelvoorkomende fouten

- **DPIA pas invullen vlak voor livegang:** als uit de beoordeling blijkt dat een SaaS-pakket geen automatische verwijderfunctie of EU-opslag ondersteunt, is aanpassen na aanschaf vaak onbetaalbaar.
- **Productiedata één-op-één kopiëren naar Test/Acceptatie:** ontwikkelaars hebben bijna nooit echte klant- of personeelsgegevens nodig; gebruik datamasking of synthetische testdata.
- **Persoonsgegevens lekken via debug- en foutlogs:** een API die volledige JSON-payloads logt bij HTTP 500-fouten omzeilt alle databasebeveiliging en bewaartermijnen.
- **Back-upretentie vergeten bij het recht op vergetelheid:** beloven dat gegevens binnen 24 uur overal gewist zijn terwijl immutable back-ups nog 90 dagen bewaard blijven; leg deze technische uitzondering en herstelprocedure vooraf vast.

## Controle achteraf

Controleer vóór de formele goedkeuring van het ontwerp:

1. Zijn alle externe leveranciers en subverwerkers opgenomen voor een **verwerkersovereenkomst (DPA)**?
2. Is er een geautomatiseerd mechanisme ontworpen voor het naleven van de maximale bewaartermijnen?
3. Heeft de Functionaris Gegevensbescherming (FG) schriftelijk advies uitgebracht en zijn eventuele hoge restrisico's gemeld vóór start van de verwerking?
---
id: ontwerp-werkplekarchitectuur-modern-workplace
title: Werkplekarchitectuur ontwerpen (Modern Workplace vs. VDI vs. Hybride)
category: ontwerp
subcategory: architectuur
description: Keuzekader en referentieontwerp voor eindgebruikerswerkplekken met vergelijking tussen Cloud-native Modern Workplace, hybride domeinbeheer en VDI/DaaS.
kind: concept
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft Intune, Entra ID, Windows Autopilot, Azure Virtual Desktop, Active Directory]
tags: [werkplekarchitectuur, modern-workplace, intune, autopilot, entra-id, hybrid-join, vdi, avd, citrix, mdm, mam, endpoint-management, ontwerp]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [requirements-verzamelen, ontwerp-remote-access-vpn-ztna, iso27001-bio-informatiebeveiliging-basis-ontwerp, migratieplan-opstellen]
status: general
errorcodes: []
source: Microsoft Entra & Intune Architecture | https://learn.microsoft.com/en-us/mem/intune/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit keuzekader bij het ontwerpen of moderniseren van de eindgebruikersomgeving. Je bepaalt op basis van applicatielandschap, mobiliteit, beveiligingseisen en beheerlast of gebruikers werken op een **Cloud-native Modern Workplace** (Entra Joined + Intune), een **Hybride werkplek** (Hybrid Joined + GPO/Co-management) of een **centrale virtuele werkplek** (VDI / Azure Virtual Desktop / Citrix).

## Architectuurvarianten vergeleken

Het belangrijkste breekpunt in elk werkplekontwerp is **applicatie- en opslagafhankelijkheid**: zodra dikke client-serverapplicaties lage netwerklatentie (< 5 ms) naar een on-premises database eisen, voldoet een losse cloudlaptop over internet vaak niet zonder VDI of applicatiepublicatie.

| Kenmerk | Cloud-native (Modern Workplace) | Hybride werkplek (Tussenstap) | VDI / DaaS (AVD / Citrix) |
| :--- | :--- | :--- | :--- |
| **Identiteit & Join** | Microsoft Entra Joined | Entra Hybrid Joined (+ on-prem AD) | Entra of AD Joined sessiehosts |
| **Uitrol & Provisioning** | Windows Autopilot (zero-touch) | SCCM / MDT of Autopilot met zichtlijn naar DC | Golden Image / Hostpool provisioning |
| **Configuratiebeheer** | Microsoft Intune (MDM + Security Baselines) | GPO + Intune Co-management | Centrale image + FSLogix profielcontainers |
| **Data-opslag** | OneDrive, SharePoint Online, SaaS | SMB-fileshares (`\\SRV-FS-01`) + OneDrive | Centraal naast de backendservers (geen data op endpoint) |
| **Beste keuze voor** | Mobiele kenniswerkers, SaaS/web-apps | Gefaseerde migratie vanaf legacy AD | Zware CAD/3D-apps, legacy client-server, BYOD/uitzendkrachten |

> [!VERIFIEER] Voor Windows Autopilot, Intune MDM, Conditional Access en Azure Virtual Desktop zijn specifieke gebruikerslicenties vereist (zoals Microsoft 365 Business Premium of Enterprise E3/E5). Controleer de actuele licentierechten voordat je het ontwerp financieel laat goedkeuren.

### Referentieblauwdruk: Persona- en beleidsopbouw

Verdeel gebruikers in het ontwerp in **persona's** in plaats van één standaardwerkplek voor iedereen te forceren:

```yaml safe
# Bestand: workplace-blueprint.yaml
organisatie: "Contoso B.V."
primair_domein: "contoso.nl"

personas:
  - naam: "Kenniswerker & Buitendienst"
    aantal: 180
    architectuur: "Cloud-native Modern Workplace"
    device: "Corporate laptop Windows 11 Pro/Enterprise via Autopilot"
    authenticatie: "Windows Hello for Business + Conditional Access"
    opslag: "OneDrive Known Folder Move + SharePoint Online"

  - naam: "Financien & Legacy ERP"
    aantal: 25
    architectuur: "Cloud-native laptop + gepubliceerde RemoteApp in AVD"
    device: "Standaard Autopilot laptop"
    applicatiepad: "AVD Hostpool (10.20.50.0/24) dicht bij SRV-SQL-01 (10.20.40.10)"

beveiligingsbaseline_intune:
  bitlocker: "Verplicht XTS-AES 256, recovery key automatisch naar Entra ID"
  lokale_admin: "Uitgeschakeld voor gebruiker; Windows LAPS actief voor support"
  update_rings:
    pilot_it: "Uitstel 0 dagen (10 toestellen)"
    productie: "Uitstel 7 dagen kwaliteitsupdates, deadline 5 dagen"
  app_protection_byod: "Alleen MAM op prive-telefoons (kopieren naar prive-apps geblokkeerd)"
```

## Voorbeeld

Voordat je een bestaande on-premises werkplekomgeving (`contoso.local`) omzet naar Cloud-native of VDI, controleer je op een referentiewerkplek (`WKS-FIN-04`) de huidige domein-joinstatus, MDM-inschrijving en actieve SMB-koppelingen om verborgen afhankelijkheden te ontdekken:

```powershell safe
# Inventariseer Entra/AD join-status en gekoppelde netwerkschijven op een referentie-pc
dsregcmd /status | Select-String "AzureAdJoined|DomainJoined|DomainName|MdmUrl"
Get-SmbMapping | Select-Object LocalPath, RemotePath, Status
```

Voorbeelduitvoer van een nog hybride ingerichte werkplek:

```text output
    AzureAdJoined : YES
    DomainJoined : YES
    DomainName : CONTOSO
    MdmUrl : https://enrollment.manage.microsoft.com/enrollmentserver/discovery.svc

LocalPath RemotePath                  Status
--------- ----------                  ------
H:        \\SRV-FS-01.contoso.local\Users$\j.jansen   OK
P:        \\SRV-FS-01.contoso.local\Projecten         OK
S:        \\SRV-ERP-01.contoso.local\ClientBin        OK
```

Uit deze inventarisatie blijkt dat `S:` nog binaries laadt vanaf `SRV-ERP-01.contoso.local`. In het nieuwe ontwerp moet dit ERP-pakket eerst naar SaaS gemigreerd worden of via een RemoteApp/AVD-sessie worden aangeboden voordat `DomainJoined` kan vervallen.

## Veelvoorkomende fouten

- **Nieuwe laptops standaard Entra Hybrid Joined uitrollen met Autopilot:** Microsoft raadt Hybrid Join voor nieuwe Autopilot-implementaties sterk af vanwege complexe lijn-naar-DC-eisen tijdens uitrol; kies direct voor **Entra Joined** met Cloud Kerberos Trust voor eventuele resterende fileshares.
- **GPO's één-op-één proberen na te bouwen in Intune:** oude Group Policies bevatten vaak tientallen verouderde instellingen; start bij Modern Workplace vanuit de officiële **Intune Security Baselines** en voeg alleen noodzakelijke beleidsregels toe.
- **Lokale beheerdersrechten openlaten omdat één oud pakket daarom vraagt:** los dit op met Endpoint Privilege Management (EPM) of verplaats het pakket naar een gecontroleerde VDI-app, niet door de gebruiker Local Admin te maken.
- **Geen update-ringen ontwerpen:** alle 200 werkplekken op dag nul tegelijk Windows- en driverupdates laten installeren kan een hele afdeling platleggen bij een foutieve update.

## Controle achteraf

Valideer het werkplekontwerp met een pilotgroep van 5 tot 10 gebruikers vóór brede uitrol:

1. Rolt een schoon toestel via **Autopilot** binnen 30 minuten volledig automatisch uit zonder handmatige IT-handelingen of lokaal admin-account?
2. Werkt SSO naar zowel cloudapps als eventuele on-premises resources (via Cloud Kerberos Trust of ZTNA)?
3. Wordt een niet-compliant toestel (bijv. uitgeschakelde firewall of verouderde OS-build) daadwerkelijk geblokkeerd door **Conditional Access**?
---
id: ontwerp-remote-access-vpn-ztna
title: Remote Access ontwerpen met VPN en Zero Trust Network Access (ZTNA)
category: ontwerp
subcategory: architectuur
description: Ontwerpprincipes en vergelijking voor veilige thuiswerk- en beheertoegang met IPsec/SSL-VPN, WireGuard en Zero Trust Network Access (ZTNA).
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [ZTNA, WireGuard, IPsec, RADIUS, Conditional Access]
tags: [remote-access, vpn, ztna, zero-trust, split-tunnel, full-tunnel, wireguard, ipsec, ssl-vpn, always-on-vpn, mfa, conditional-access, netwerkontwerp]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [ontwerp-werkplekarchitectuur-modern-workplace, vlan-subnetplan-vlsm, ip-adresplan-sjabloon, iso27001-bio-informatiebeveiliging-basis-ontwerp]
status: general
errorcodes: []
source: NIST SP 800-207 Zero Trust Architecture | https://csrc.nist.gov/publications/detail/sp/800-207/final | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpkader om veilige toegang op afstand in te richten voor thuiswerkers, externe leveranciers en systeembeheerders. Waar een klassieke **client-VPN** een apparaat op netwerkniveau (laag 3) aan het bedrijfsnetwerk koppelt, geeft **Zero Trust Network Access (ZTNA)** pas na controle van identiteit én apparaatstatus toegang tot één specifieke applicatie, zonder het achterliggende subnet bloot te stellen.

## VPN versus ZTNA en tunnelkeuzes

Bij elk ontwerp voor toegang op afstand maak je eerst onderscheid tussen **netwerktoegang** en **applicatietoegang**, en bij VPN tussen **Full Tunnel** (al het internetverkeer loopt via de bedrijfsfirewall) en **Split Tunnel** (alleen verkeer naar interne RFC1918-subnetten gaat door de tunnel, Microsoft 365/Teams gaat direct naar buiten).

| Criterium | Klassieke Client-VPN (IPsec / WireGuard / OpenVPN) | Zero Trust Network Access (ZTNA / App Proxy) |
| :--- | :--- | :--- |
| **Toegangsniveau** | Netwerklaag (IP-routering naar toegewezen subnetten) | Applicatielaag of per-poort microtunnel via broker/connector |
| **Aanvalsoppervlak extern** | Publiek bereikbare VPN-concentrator (UDP 500/4500 of 443) | Geen inkomende poorten op de firewall; connector bouwt uitgaande TLS-tunnel op |
| **Lateral movement risico** | Hoog als firewall de VPN-pool (`10.20.250.0/24`) te breed doorlaat | Zeer laag; gebruiker ziet alleen de gepubliceerde app (`erp.contoso.nl`) |
| **Device posture check** | Beperkt (tenzij gekoppeld aan NAP/NAC of certificaat + MDM) | Standaard continu per sessie (OS-versie, EDR actief, MFA-sterkte) |
| **Geschikt voor** | Beheerprotocollen, VoIP/server-push, complexe multi-poort legacy apps | Webapps, SMB/RDP via broker, externe leveranciers zonder bedrijfs-pc |

> [!VERIFIEER] Veel traditionele SSL-VPN-appliances op TCP/443 zijn doelwit van kritieke zero-day kwetsbaarheden. Controleer bij de firewallleverancier of SSL-VPN nog wordt ondersteund (diverse fabrikanten faseren SSL-VPN uit ten gunste van IKEv2/IPsec of ZTNA) en schakel altijd certificaat- plus SAML/OIDC-MFA in.

### Ontwerpsjabloon: Gesegmenteerde Remote Access Policy

Combineer voor het mkb of enterprise-omgevingen ZTNA voor reguliere gebruikers en leveranciers met een strikt afgeschermde IP-pool wanneer netwerktoegang onvermijdelijk is:

```yaml safe
# Bestand: remote-access-design.yaml
omgeving: "Contoso Hoofdkantoor (10.20.0.0/16)"
identiteitsbron: "Microsoft Entra ID (SAML 2.0 + Conditional Access)"

toegangsprofielen:
  - profiel: "Standaard Medewerker"
    technologie: "ZTNA Client / Private Access"
    vereiste: "Entra Joined + Intune Compliant + Phishing-resistant MFA"
    toegelaten_doelen:
      - "intranet.contoso.local:443 (SRV-WEB-01 - 10.20.10.20)"
      - "SRV-FS-01.contoso.local:445 (Alleen SMB fileshares)"
    split_tunnel_uitzondering: "Microsoft 365, Teams media en Windows Update direct naar internet"

  - profiel: "IT Systeembeheer (Tier-1)"
    technologie: "IKEv2/IPsec Always On VPN (Device + User Tunnel)"
    vpn_ip_pool: "10.20.250.0/26"
    vereiste: "PAW/Beheerlaptop + TPM-apparaatcertificaat + FIDO2"
    toegelaten_doelen:
      - "10.20.99.10:3389 (Alleen Jumpserver SRV-JMP-01, GEEN directe RDP naar servers)"

  - profiel: "Externe Leverancier (HVAC / Applicatiebeheer)"
    technologie: "Clientless ZTNA / Bastion Browser Portal"
    vereiste: "Gastaccount met MFA + goedkeuring via JIT Access (max 4 uur)"
    toegelaten_doelen:
      - "10.20.60.15:443 (Alleen gebouwbeheersysteem SRV-BMS-01)"
```

## Voorbeeld

Nadat op beheerlaptop `WKS-ADM-01` een split-tunnel VPN met pooladres `10.20.250.14` is ingericht, verifieer je dat alleen interne routes door de VPN-interface lopen, dat jumpserver `SRV-JMP-01` (`10.20.99.10`) bereikbaar is en dat directe toegang naar databaseserver `SRV-SQL-01` (`10.20.40.10`) door de firewall wordt geblokkeerd:

```powershell safe
# Controleer toegewezen VPN-routes en test segmentatie naar jumpserver vs. databaseserver
Get-NetRoute -AddressFamily IPv4 | Where-Object { $_.DestinationPrefix -like "10.20.*" } |
    Select-Object DestinationPrefix, NextHop, InterfaceAlias, RouteMetric
Test-NetConnection -ComputerName 10.20.99.10 -Port 3389 | Select-Object ComputerName, RemotePort, TcpTestSucceeded
Test-NetConnection -ComputerName 10.20.40.10 -Port 1433 -WarningAction SilentlyContinue | Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

Verwachte uitvoer volgens het least-privilege ontwerp:

```text output
DestinationPrefix NextHop      InterfaceAlias       RouteMetric
----------------- -------      --------------       -----------
10.20.99.0/24     10.20.250.1  Contoso-Admin-VPN    15
10.20.250.0/26    0.0.0.0      Contoso-Admin-VPN    15

ComputerName RemotePort TcpTestSucceeded
------------ ---------- ----------------
10.20.99.10        3389             True
10.20.40.10        1433            False
```

## Veelvoorkomende fouten

- **Eén `ANY-to-LAN` firewallregel voor de hele VPN-pool:** zodra één thuiswerk-pc besmet raakt met ransomware, kan de aanvaller alle servers en back-ups op `10.20.0.0/16` direct bereiken.
- **IP-adresoverlap met thuisrouters:** een intern of VPN-subnet op `192.168.1.0/24`, `192.168.2.0/24` of `192.168.178.0/24` botst met vrijwel elke Nederlandse thuisrouter (Experia Box, FRITZ!Box, Ziggo), waardoor split-tunneling faalt. Gebruik reeksen uit `10.x.x.x` of `172.16-31.x.x`.
- **Al het Teams- en videoverkeer door een Full Tunnel sturen:** dit veroorzaakt hoge latentie, haperingen in audio/video en overbelasting van de centrale internetverbinding op kantoor zonder extra beveiligingswaarde voor versleuteld M365-verkeer.
- **Lokale wachtwoordauthenticatie op de firewall zonder MFA of certificaat:** wachtwoord-spraying tegen publieke VPN-portalen is een van de meest misbruikte initiële aanvalsvectoren; koppel altijd aan SAML/OIDC of RADIUS met MFA en schakel ongebruikte lokale VPN-accounts uit.

## Controle achteraf

Voer bij oplevering van de remote-accessoplossing deze vier controles uit:

1. **Poortscan vanaf internet:** controleer dat bij ZTNA geen inkomende poorten openstaan, of dat bij IPsec uitsluitend de strikt benodigde UDP-poorten met actuele firmware bereikbaar zijn.
2. **Segmentatietest:** verifieer vanaf elk profiel dat niet-geautoriseerde VLAN's en poorten actief worden geweigerd (`Deny` + logregel in SIEM).
3. **DNS- en split-tunnelcheck:** controleer dat interne namen (`*.contoso.local`) via interne DNS resolven zonder DNS-lek naar buiten, terwijl publieke SaaS-diensten de optimale route volgen.
4. **Intrekkingstest:** blokkeer een testaccount in Entra ID en controleer binnen hoeveel minuten een bestaande actieve VPN- of ZTNA-sessie daadwerkelijk wordt verbroken.