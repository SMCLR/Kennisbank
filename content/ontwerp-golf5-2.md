---
id: ontwerp-database-high-availability-failover-kosten
title: Database high availability, failover en licentiekosten ontwerpen
category: ontwerp
subcategory: Beschikbaarheid en architectuur
description: Keuzekader voor het ontwerpen van database high availability met failover-mechanismen, RPO- en RTO-doelen en licentiekosten.
kind: reference
platform: SQL Server / PostgreSQL / Linux / Windows Server
difficulty: gevorderd
tech: [SQL Server, PostgreSQL, Patroni, Always On, Failover Clustering]
tags: [database, high-availability, failover, rpo, rto, replicatie, always-on, patroni, licentiekosten, quorum, split-brain, beschikbaarheid]
wp: [P2-K1-W1, P2-K1-W2, B1-K1-W2]
related: [high-availability-beschikbaarheid-sla-rekenen, disaster-recovery-plan-bcp-sjabloon, capaciteitsplanning, backup-herstelprocedure]
status: general
errorcodes: []
source: Microsoft SQL Server High Availability Documentation | https://learn.microsoft.com/en-us/sql/sql-server/failover-clusters/high-availability-solutions-sql-server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentiekader wanneer je een hoogbeschikbare database-architectuur ontwerpt en een onderbouwde afweging moet maken tussen dataverlies (RPO), hersteltijd (RTO), failover-automatisering en totale licentie- en infrastructuurkosten.

## HA-patronen, failover en kostenvergelijking

Een database is vaak het enige stateful onderdeel in een applicatielandschap en daardoor het lastigst om zonder dataverlies uit te laten wijken. De keuze hangt direct samen met de gevraagde SLA en het beschikbare budget.

| Patroon | Replicatie | Richtwaarde RPO | Richtwaarde RTO | Failover | Kostenimpact |
| --- | --- | --- | --- | --- | --- |
| Warm standby met log shipping | Asynchroon | 5 tot 15 minuten | 15 tot 60 minuten | Handmatig | Laag |
| SQL Server Always On Basic AG | Synchroon of asynchroon | 0 seconden (synchroon) | 30 tot 90 seconden | Automatisch (2 nodes) | Gemiddeld (Standard-licentie) |
| SQL Server Always On Enterprise AG | Synchroon en leesbare replica | 0 seconden | 15 tot 60 seconden | Automatisch (meerdere databases) | Hoog (Enterprise per core) |
| PostgreSQL met Patroni en etcd | Synchroon of asynchroon | 0 tot 5 seconden | 15 tot 45 seconden | Automatisch met quorum | Geen softwarelicentie, wel beheer/support |
| Failover Cluster Instance (FCI) | Gedeelde opslag (SAN) | 0 seconden | 1 tot 3 minuten | Automatisch op OS-niveau | Gemiddeld, opslag blijft risico |

> [!VERIFIEER] Licentieregels voor passieve failover-nodes verschillen per leverancier en contractvorm. Controleer bij Microsoft SQL Server of Software Assurance of een geldig abonnement actief is voor kosteloze passieve failover-rechten; zodra een secondary voor leesquery's of rapportages wordt gebruikt, is vrijwel altijd een volledige core-licentie vereist.

## Quorum en failover-configuratie

Voor automatische failover is altijd een oneven aantal stemmen (quorum) nodig, bijvoorbeeld twee databasenodes en een lichtgewicht witness- of arbiter-node. Zonder quorum ontstaat risico op split-brain, waarbij beide nodes tegelijk schrijfacties accepteren.

```yaml safe
# Voorbeeld Patroni-ontwerpparameters voor een 2-node PostgreSQL-cluster met 3 etcd-leden
scope: pg-prod-cluster
namespace: /db/
name: DB-SRV-01
bootstrap:
  dcs:
    ttl: 30
    loop_wait: 10
    retry_timeout: 10
    synchronous_mode: true
    synchronous_mode_strict: false
    maximum_lag_on_failover: 1048576
```

Houd bij synchrone replicatie de netwerklatentie tussen nodes onder 2 milliseconden. Plaats bij uitwijk over twee rekencentra de witness-node op een derde, onafhankelijke locatie of in de cloud.

## Voorbeeld

Onderstaande statusuitvoer laat een gezond PostgreSQL-cluster met automatische failover zien op `DB-SRV-01` en `DB-SRV-02` binnen domein `contoso.local`, inclusief een geplande switchover-controle.

```text output
+ Cluster: pg-prod-cluster (7382910482910384912) ----+-----------+----+-----------+
| Member    | Host        | Role         | State     | TL | Lag in MB |
+-----------+-------------+--------------+-----------+----+-----------+
| DB-SRV-01 | 10.20.10.5  | Leader       | running   |  4 |           |
| DB-SRV-02 | 10.20.10.6  | Sync Standby | streaming |  4 |         0 |
+-----------+-------------+--------------+-----------+----+-----------+
Witness/DCS quorum: etcd-01 (10.20.10.7), etcd-02 (10.20.10.8), etcd-03 (10.20.10.9) - HEALTHY
Laatste failover-test: 2026-11-18 | Gemeten RTO: 24 seconden | Dataverlies (RPO): 0 transacties
```

## Veelvoorkomende fouten

- **Geen witness-node inrichten**: bij een 2-node cluster zonder externe stem leidt een netwerkbreuk tot stilstand of split-brain.
- **Synchrone replicatie over trage WAN-verbindingen**: hoge latentie vertraagt elke `COMMIT` op de primaire database en schaadt de applicatieprestaties.
- **HA verwarren met back-up**: een foutieve `DROP TABLE` of ransomware wordt direct gerepliceerd naar de standby; losse, onveranderlijke back-ups blijven verplicht.
- **Licentiekosten van leesbare replica onderschatten**: zodra applicaties of back-ups de secundaire node actief belasten, vervalt het passieve failover-recht.

## Controle achteraf

Verifieer na inrichting de replicatiestatus, de actuele replicatievertraging en voer periodiek een geplande failover-test uit buiten piekuren.

```sql safe
-- SQL Server: controleer synchronisatiestatus van Availability Group replica's
SELECT
    ar.replica_server_name,
    drs.synchronization_state_desc,
    drs.synchronization_health_desc,
    drs.log_send_queue_size,
    drs.redo_queue_size
FROM sys.dm_hadr_database_replica_states AS drs
JOIN sys.availability_replicas AS ar
    ON drs.replica_id = ar.replica_id;
```
---
id: ontwerp-service-desk-selfservice-shift-left-strategie
title: Servicedesk, selfservice en shift-left-strategie ontwerpen
category: ontwerp
subcategory: Servicebeheer en organisatie
description: Inrichtingsmodel voor een gelaagde servicedesk met selfserviceportaal, kennisbank en shift-left-strategie om kosten en doorlooptijd te verlagen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL 4, TOPdesk, ServiceNow, Entra ID SSPR, KCS]
tags: [servicedesk, selfservice, shift-left, itil, itsm, tier-0, eerstelijns, kennisbank, incidentbeheer, escalatie, sla, automatisering]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W1]
related: [requirements-verzamelen, runbook-standaardprocedure-sop-sjabloon, monitoring-alerting-ontwerp, ontwerp-projectdocumentatie-pid-ontwerp-test-overdracht]
status: practice
errorcodes: []
source: AXELOS ITIL 4 Foundation | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze strategie wanneer je een servicedesk ontwerpt of herinricht om terugkerende incidenten en standaardaanvragen dichter bij de eindgebruiker op te lossen, waardoor specialisten meer tijd overhouden voor complexe vraagstukken.

## Supportlagen en het shift-left-principe

Shift-left betekent dat kennis, rechten en automatisering stapsgewijs van dure specialisten (rechts) naar eerstelijns medewerkers en selfservice (links) worden verplaatst. Hierdoor daalt zowel de gemiddelde oplostijd als de kostprijs per ticket.

| Supportlaag | Doelgroep en kanaal | Typische taken | Streeftijd oplossing | Relatieve kosten |
| --- | --- | --- | --- | --- |
| Tier 0 (Selfservice) | Eindgebruiker via portaal en kennisbank | Wachtwoordreset, MFA-herstel, softwareaanvraag, FAQ | Direct (onder 5 minuten) | Zeer laag |
| Tier 1 (Servicedesk) | Eerstelijns servicedeskmedewerker | Standaardincidenten, triage, standaardwijzigingen, intake | Binnen 30 minuten | Laag |
| Tier 2 (Beheer) | Systeem- en werkplekbeheerders | Complexe storingen, netwerkproblemen, GPO en Intune | Binnen 4 uur | Gemiddeld |
| Tier 3 (Specialist) | Architecten, DBA en externe leveranciers | Diepgaande foutanalyse, bugs, architectuurwijzigingen | Volgens SLA en probleembeheer | Hoog |

> [!VERIFIEER] Geautomatiseerde selfservicefuncties zoals Microsoft Entra ID Self-Service Password Reset (SSPR) met on-premises writeback en geavanceerde ITSM-workflows vereisen vaak aanvullende licenties (bijvoorbeeld Entra ID P1 of specifieke ITSM-modules). Controleer de actuele licentievoorwaarden per pakket.

## Routeringsontwerp en shift-left-criteria

Leg voor elke veelvoorkomende melding vast wanneer een taak naar links mag schuiven. Een taak is geschikt voor Tier 0 of Tier 1 als het volume hoog is, het risico laag blijft en de uitvoering standaardiseerbaar is met een duidelijke werkinstructie of automatische workflow.

```yaml safe
# Voorbeeld van shift-left routeringsregels in een ITSM-ontwerp
servicedesk_routing:
  - categorie: wachtwoord_vergeten
    huidige_laag: Tier-1
    doellaag: Tier-0
    automatisering: Entra ID SSPR via selfserviceportaal
    escalatie_naar: Tier-1 bij geblokkeerde MFA
  - categorie: software_installatie_standaard
    huidige_laag: Tier-2
    doellaag: Tier-0
    automatisering: Intune Bedrijfsportaal met automatische goedkeuring
    escalatie_naar: Tier-2 bij licentietekort
  - categorie: rechten_netwerkmap
    huidige_laag: Tier-2
    doellaag: Tier-1
    automatisering: ITSM-formulier met akkoord van mapeigenaar en PowerShell-runbook
    escalatie_naar: Tier-2 bij afwijkende NTFS-overerving
```

Koppel dit model aan Knowledge-Centered Service (KCS): elke keer dat Tier 2 een nieuw probleem oplost, wordt direct een beknopt kennisartikel opgesteld voor Tier 1 of Tier 0.

## Voorbeeld

Onderstaande maandrapportage van het selfserviceportaal `PORTAL-01.contoso.local` (`10.20.10.12`) toont het effect drie maanden na invoering van shift-left voor de top drie meldingen.

```text output
=== Maandoverzicht Servicedesk & Shift-Left (contoso.local) ===
Bron: PORTAL-01 (10.20.10.12) | Periode: 2026-11
Totaal geregistreerde hulpvragen : 1.420
Afgehandeld via Tier 0 (Portaal) :   454 (32,0% deflection rate)
Afgehandeld via Tier 1 (FCR)     :   753 (77,9% van resterende tickets)
Geescaleerd naar Tier 2 / Tier 3 :   213 (15,0% van totaal)

Top 3 verschoven aanvragen:
1. Wachtwoordreset (SSPR)        : 248x via Tier 0 (voorheen Tier 1)
2. Standaardsoftware aanvragen   : 119x via Tier 0 (voorheen Tier 2)
3. Gedeelde mailbox toegang      :  87x via Tier 1 (voorheen Tier 2)
Gemiddelde klanttevredenheid     : 8,4 / 10
```

## Veelvoorkomende fouten

- **Verouderde of technische kennisbankartikelen**: als handleidingen vol vakjargon staan of oude schermafbeeldingen tonen, bellen gebruikers alsnog direct de servicedesk.
- **Alleen sturen op doorlooptijd per ticket**: een strenge norm op beltijd moedigt medewerkers aan om tickets snel door te schuiven naar Tier 2 in plaats van zelf op te lossen.
- **Selfservice zonder heldere escalatieroute**: gebruikers raken gefrustreerd als een portaalformulier vastloopt en er geen duidelijke knop is om hulp in te schakelen.
- **Geen eigenaarschap op kennisartikelen**: zonder kwartaalreview vervuilt de kennisbank en daalt het vertrouwen bij zowel gebruikers als medewerkers.

## Controle achteraf

Meet maandelijks of de shift-left-strategie daadwerkelijk effect heeft zonder dat de kwaliteit daalt.

```text safe
KPI-verificatie servicedeskontwerp:
1. Deflection Rate (Tier 0): percentage hulpvragen opgelost zonder medewerker (streefwaarde minimaal 25%).
2. First Contact Resolution (FCR): percentage Tier 1-tickets direct opgelost zonder escalatie (streefwaarde minimaal 75%).
3. Heropeningspercentage: percentage gesloten tickets dat binnen 7 dagen opnieuw opent (streefwaarde onder 5%).
4. Kennisbankdekking: minimaal 80% van de top-20 incidentcategorieen gekoppeld aan een actueel KCS-artikel.
```
---
id: ontwerp-identiteitsbeheer-hybride-entra-ad-keuzes
title: Hybride identiteitsbeheer ontwerpen met Active Directory en Entra ID
category: ontwerp
subcategory: Identiteits- en toegangsbeheer
description: Ontwerpkeuzes voor hybride authenticatie, synchronisatie en uitwijk tussen on-premises Active Directory en Microsoft Entra ID.
kind: reference
platform: Windows Server 2022/2025 / Microsoft Entra ID
difficulty: gevorderd
tech: [Active Directory, Microsoft Entra ID, Entra Connect, Entra Cloud Sync, AD FS]
tags: [identiteitsbeheer, iam, hybride, active-directory, entra-id, phs, pta, adfs, sso, sspr, synchronisatie, authenticatie]
wp: [P2-K1-W1, P2-K1-W2, B1-K1-W1]
related: [ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, migratieplan-opstellen, technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer]
status: official
errorcodes: []
source: Microsoft Entra Hybrid Identity Documentation | https://learn.microsoft.com/en-us/entra/identity/hybrid/choose-ad-authn | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieontwerp wanneer een organisatie zowel on-premises Active Directory als Microsoft 365 of Azure gebruikt en je de juiste authenticatiemethode, synchronisatie-architectuur en uitwijkstrategie moet bepalen.

## Hybride authenticatiemethoden vergelijken

Microsoft adviseert standaard Password Hash Synchronization (PHS) in combinatie met Seamless Single Sign-On, tenzij zwaarwegende compliance-eisen directe on-premises validatie of federatie afdwingen.

| Methode | Authenticatie vindt plaats in | Werkt cloud-login bij on-prem storing | Extra infrastructuur nodig | Beheercomplexiteit |
| --- | --- | --- | --- | --- |
| Password Hash Synchronization (PHS) | Microsoft Entra ID (hash-van-hash) | Ja, gebruikers blijven inloggen | Alleen sync-server of Cloud Sync-agent | Laag |
| Pass-through Authentication (PTA) | On-premises AD via PTA-agents | Nee, tenzij PHS als fallback actief is | Minimaal 2 PTA-agentservers | Gemiddeld |
| Federatie (AD FS) | On-premises AD FS-farm | Nee, tenzij PHS-fallback geactiveerd wordt | AD FS-servers en Web Application Proxy | Hoog |

Naast de authenticatiemethode kies je de synchronisatie-engine:

- **Microsoft Entra Connect Sync**: geschikt bij complexe filterregels, Exchange Hybrid-attributen, apparaat-writeback of grote omgevingen boven de limieten van Cloud Sync. Richt altijd een tweede server in als passieve **Staging Server**.
- **Microsoft Entra Cloud Sync**: lichtgewicht agents op meerdere servers zonder centrale SQL-database, ideaal voor meerdere losse AD-forests en eenvoudige hoge beschikbaarheid.

> [!VERIFIEER] Functies zoals Conditional Access, Entra ID Identity Protection (lekdetectie voor gelekte wachtwoorden via PHS) en Self-Service Password Reset met on-premises writeback vereisen specifieke Microsoft Entra ID-licenties (zoals P1 of P2). Controleer de licentievereisten op de actuele Microsoft Learn-pagina voordat je deze functies in het ontwerp opneemt.

## Ontwerpcontrole in PowerShell

Controleer vooraf in Active Directory of gebruikers een routeerbaar UPN-achtervoegsel gebruiken (zoals `@contoso.nl` in plaats van `@contoso.local`) en verifieer op de synchronisatieserver de actieve planning en staging-modus.

```powershell safe
# Controleer beschikbare UPN-achtervoegsels en tel accounts met niet-routeerbare .local UPN
Get-ADForest | Select-Object -ExpandProperty UPNSuffixes
(Get-ADUser -Filter "UserPrincipalName -like '*.local'").Count

# Controleer Microsoft Entra Connect synchronisatie-instellingen op de sync-server
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, NextSyncCycleStartTimeInUTC
```

## Voorbeeld

Onderstaande uitvoer toont een ontworpen hybride omgeving waarbij `ADSYNC-01.contoso.local` (`10.20.10.20`) de actieve synchronisatie uitvoert met PHS en `ADSYNC-02.contoso.local` (`10.20.10.21`) als staging server paraat staat.

```text output
Server               : ADSYNC-01.contoso.local (10.20.10.20)
AuthenticationMethod : PasswordHashSynchronization + SeamlessSSO
SyncCycleEnabled     : True
StagingModeEnabled   : False
PasswordWriteback    : Enabled
LastSyncResult       : Success (2026-12-02 10:30:00 UTC) | SyncedUsers: 482 | Errors: 0

Backup Server        : ADSYNC-02.contoso.local (10.20.10.21)
StagingModeEnabled   : True
ConfigParityCheck    : OK (identieke OU-filtering en sync-regels)
```

## Veelvoorkomende fouten

- **Synchroniseren met een `.local`-UPN**: gebruikers krijgen dan een `.onmicrosoft.com`-aanmeldnaam in Entra ID, wat verwarring en problemen met SSO veroorzaakt.
- **Geen Staging Server inrichten bij Entra Connect**: bij uitval van de enige synchronisatieserver moet de volledige configuratie opnieuw worden opgebouwd.
- **PTA of AD FS inzetten zonder PHS-fallback**: bij een internet- of stroomstoring op kantoor kunnen thuiswerkers niet meer bij Microsoft 365.
- **Conditional Access configureren zonder break-glass-accounts**: een verkeerde beleidsregel kan alle beheerders buitensluiten; houd altijd twee cloud-only noodaccounts buiten Conditional Access en MFA-wijzigingen.

## Controle achteraf

Verifieer na implementatie of een testgebruiker zonder fouten synchroniseert, een routeerbare UPN heeft en via zowel het interne netwerk als extern succesvol aanmeldt.

```powershell safe
# Controleer het laatste synchronisatieresultaat per connector op de sync-server
Get-ADSyncRunProfileResult | Select-Object -First 5 ConnectorName, RunProfileName, Result, EndDate
```
---
id: ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen
title: Beveiligingsarchitectuur ontwerpen met Defense in Depth-lagen
category: ontwerp
subcategory: Beveiligingsarchitectuur
description: Gelaagd beveiligingsontwerp volgens Defense in Depth om het aanvalsoppervlak te verkleinen en laterale beweging in het netwerk te stoppen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Zero Trust, Firewall, VLAN, EDR, SIEM]
tags: [security, beveiligingsarchitectuur, defense-in-depth, zero-trust, segmentatie, hardening, least-privilege, edr, siem, mfa, firewall, risicobeheer]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W2]
related: [technische-risicoanalyse, vlan-subnetplan-vlsm, ontwerp-identiteitsbeheer-hybride-entra-ad-keuzes, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: NIST Cybersecurity Framework en Zero Trust Architecture | https://www.nist.gov/cyberframework | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Defense in Depth bij het ontwerpen van een IT-infrastructuur zodat geen enkele losse beveiligingsmaatregel een single point of failure vormt. Als een aanvaller een laag doorbreekt, remmen en detecteren de volgende lagen de aanval.

## De zeven lagen van Defense in Depth

Een robuuste beveiligingsarchitectuur combineert preventieve, detectieve en herstellende maatregelen over zeven samenhangende lagen.

| Laag | Belangrijkste dreiging | Concrete ontwerpmaatregelen |
| --- | --- | --- |
| 1. Fysiek | Diefstal, ongeautoriseerde toegang tot serverruimte | Pascontrole, afsluitbare racks, cameratoezicht, uitschakelen ongebruikte switchpoorten |
| 2. Perimeter | Poortscans, DDoS, misbruik van publieke diensten | Next-Gen Firewall, WAF, VPN met MFA, DMZ voor publieke servers |
| 3. Intern netwerk | Laterale beweging, ARP-spoofing, ransomware-verspreiding | VLAN-segmentatie, interne firewallregels (default deny), NAC (802.1X) |
| 4. Endpoint en server | Malware, privilege escalation, ongepatchte kwetsbaarheden | CIS-hardening, patchbeheer, EDR-agent, hostfirewall, BitLocker |
| 5. Applicatie | SQL-injectie, zwakke API-koppelingen, verouderde libraries | Veilige configuratie, TLS 1.3, inputvalidatie, kwetsbaarheidsscans |
| 6. Identiteit | Phishing, gestolen wachtwoorden, overmatige rechten | Phishingbestendige MFA, Least Privilege, RBAC, aparte beheeraccounts (Tiering) |
| 7. Data | Datalek, versleuteling door ransomware | Encryptie at rest en in transit, DLP, classificatie, offline of immutable back-ups |

> [!VERIFIEER] Exacte hardening-instellingen (zoals CIS Benchmarks en NCSC-richtlijnen) veranderen per besturingssysteemversie en beveiligingsniveau. Controleer altijd de actuele baseline voor Windows Server 2022/2025 of de gebruikte Linux-distributie voordat je groepsbeleid uitrolt.

## Zonemodel en beleidsmatrix

Vertaal de lagen naar concrete regels per netwerkzone. Scheid beheerverkeer strikt van gebruikers- en serververkeer en sta alleen noodzakelijke poorten toe.

```yaml safe
# Voorbeeld van een gelaagde zone- en beleidsmatrix
security_zones:
  - zone: DMZ
    vlan: 50
    toegestaan_inkomend: [HTTPS/443 vanaf internet via WAF]
    toegestaan_uitgaand: [App-API/8443 naar VLAN-20]
    verplichte_controles: [WAF, EDR, centrale syslog naar SIEM]
  - zone: Server-VLAN
    vlan: 20
    toegestaan_inkomend: [Alleen specifieke app-poorten vanaf Client-VLAN en DMZ]
    toegestaan_uitgaand: [Geen direct internet; alleen via proxy/WSUS]
    verplichte_controles: [Hostfirewall, SMB-signing, CIS Level 1, immutable back-up]
  - zone: Management-VLAN
    vlan: 99
    toegestaan_inkomend: [Alleen vanaf Privileged Access Workstation met MFA]
    toegestaan_uitgaand: [SSH/22, WinRM-HTTPS/5986, iLO/iDRAC naar beheerinterfaces]
    verplichte_controles: [Jump host, sessielogging, geen e-mail of browsen]
```

## Voorbeeld

Onderstaande architectuurcontrole toont de gelaagde status voor applicatieserver `SRV-APP-01.contoso.local` (`10.20.10.5`) achter firewall `FW-01`.

```text output
=== Defense in Depth Controle: SRV-APP-01.contoso.local (10.20.10.5) ===
[OK] Laag 2 Perimeter    : Geen directe NAT vanaf internet; verkeer via FW-01 + WAF
[OK] Laag 3 Netwerk      : Geplaatst in VLAN 20 (Server); RDP vanaf VLAN 10 geblokkeerd
[OK] Laag 4 Endpoint     : Windows Defender EDR actief | Hostfirewall 3/3 profielen AAN
[OK] Laag 6 Identiteit   : Beheer alleen via PAW-01 met Tier-1 adminaccount + MFA
[OK] Laag 7 Data         : TLS 1.3 afgedwongen | Dagelijkse immutable back-up geverifieerd
[WAARSCHUWING] Laag 4    : SMBv1 uitgeschakeld, maar SMB-encryptie op share nog optioneel
```

## Veelvoorkomende fouten

- **Vertrouwen op alleen de perimeterfirewall**: zodra een medewerker op een phishinglink klikt, kan malware zich in een plat intern netwerk vrij bewegen.
- **Standaard lokale beheerrechten voor eindgebruikers**: zonder Least Privilege krijgt een aanvaller direct volledige controle over de werkplek.
- **Logging wel aanzetten maar niet monitoren**: lokale logbestanden op een gecompromitteerde server worden vaak gewist als ze niet direct naar een centrale SIEM worden gestuurd.
- **Tijdelijke firewallregels zonder einddatum**: vergeten testregels (zoals open RDP of `Any-Any`) ondermijnen na verloop van tijd de hele segmentatie.

## Controle achteraf

Controleer op een doelserver of de hostfirewall op alle profielen actief is, SMB-signing verplicht staat en alleen verwachte poorten luisteren.

```powershell safe
# Controleer firewallprofielen, SMB-beveiliging en luisterende TCP-poorten op Windows Server
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction
Get-SmbServerConfiguration | Select-Object RequireSecuritySignature, EncryptData
Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort | Sort-Object LocalPort -Unique
```
---
id: ontwerp-projectdocumentatie-pid-ontwerp-test-overdracht
title: Projectdocumentatie opzetten van PID en ontwerp tot test en overdracht
category: ontwerp
subcategory: Projectaanpak en documentatie
description: Gestructureerde documentatieketen voor IT-infrastructuurprojecten van Project Initiatie Document tot acceptatietest en beheeroverdracht.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [PRINCE2, ITIL 4, Markdown, CMDB, Git]
tags: [projectdocumentatie, pid, functioneel-ontwerp, technisch-ontwerp, testplan, acceptatietest, overdracht, beheerdocumentatie, as-built, prince2, projectbeheer]
wp: [P2-K1-W1, P2-K1-W3, P2-K2-W2]
related: [requirements-verzamelen, wijzigingsbeheer-rfc-sjabloon, otap-straat-ontwikkel-test-acceptatie-productie, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: PRINCE2 Project Management Documentation | https://www.axelos.com/certifications/prince2 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit sjabloon en faseschema om een IT-infrastructuurproject aantoonbaar, overdraagbaar en controleerbaar te documenteren van opdrachtverstrekking tot en met de overdracht aan de beheerorganisatie.

## Documentatieketen per projectfase

Elk document bouwt voort op de vorige fase en vormt een formeel beslismoment (go/no-go) voordat de volgende stap start.

| Projectfase | Document | Kerninhoud | Goedkeuring door |
| --- | --- | --- | --- |
| 1. Initiatie | Project Initiatie Document (PID) | Aanleiding, doel, scope, out-of-scope, planning, budget, risico's | Opdrachtgever |
| 2. Ontwerp | Functioneel en Technisch Ontwerp (FO/TO) | Eisen (MoSCoW), architectuurschema, IP/VLAN-plan, keuzeverantwoording | Architect en opdrachtgever |
| 3. Realisatie | Bouwlog en Wijzigingsverzoek (RFC) | Uitgevoerde stappen, afwijkingen op het TO, terugvalplan | CAB of teamleider beheer |
| 4. Verificatie | Testplan en Testrapport (FAT/UAT) | Testgevallen, verwachte vs. werkelijke uitkomst, openstaande bevindingen | Key-user en testmanager |
| 5. Overdracht | As-built en Beheerhandboek | Definitieve configuratie, CMDB-registratie, monitoring, back-up, SOP's | Servicedesk en beheer |

> [!VERIFIEER] De verplichte onderdelen en handtekeningen verschillen per organisatie en kwaliteitsnorm (zoals PRINCE2, ISO 27001 of BIO). Stem aan het begin van het project altijd af welke vaste sjablonen de organisatie hanteert.

## Sjabloon voor het overdrachtsdossier

Gebruik onderstaande structuur om aan het einde van het project alle essentiële gegevens compleet aan de beheerorganisatie over te dragen.

```text safe
# Overdrachtsdossier - [Projectcode en naam]
Versie: 1.0 | Datum: JJJJ-MM-DD | Auteur: [Naam]

## 1. Projectreferentie en scope
- PID-versie en opdrachtgever:
- Samenvatting opgeleverde dienst:
- Buiten scope gebleven onderdelen (restpunten):

## 2. As-built configuratie en CMDB
- Servernamen, IP-adressen, VLAN en DNS-records:
- Koppelingen met Active Directory, back-up en monitoring:
- Locatie van up-to-date netwerk- en architectuurtekening:
- Verwijzing naar wachtwoordkluis (nooit wachtwoorden in dit document):

## 3. Testresultaten en acceptatie
- Verwijzing naar getekend testrapport (FAT en UAT):
- Geaccepteerde restpunten met eigenaar en streefdatum:

## 4. Beheerafspraken en runbooks
- SLA, supporttijden en escalatiepad (Tier 1/2/3 en leverancier):
- Patchvenster en back-upretentie:
- Koppeling naar standaardprocedures (SOP's) en herstelplan:

## 5. Formele decharge en overdracht
- Datum kennissessie met beheerteam:
- Akkoord projectleider / opdrachtgever / teamleider beheer:
```

## Voorbeeld

Onderstaand uittreksel toont een ingevulde overdrachtssamenvatting voor migratieproject `PRJ-2026-04` op applicatieserver `APP-01.contoso.local` (`10.20.10.50`).

```text output
=== Overdrachtscontrole Project PRJ-2026-04 (ERP-upgradetraject) ===
PID v1.2              : Goedgekeurd op 2026-09-14 door M. de Vries (IT-manager)
Technisch Ontwerp v2.0: As-built bijgewerkt na RFC-2026-118 (extra geheugen 32 GB)
Configuratie-item     : APP-01.contoso.local | IP: 10.20.10.50 | VLAN 20 | CMDB-ID: CI-0482
Acceptatietest (UAT)  : 24/24 testgevallen GESLAAGD | 1 laag-risico restpunt (rapportlay-out)
Monitoring & Back-up  : Geregistreerd in Zabbix (template-win-app) en Veeam Job ERP-Daily
Kennissessie beheer   : Afgerond op 2026-12-01 met Tier 1 en Tier 2 | Runbook SOP-084 live
Status overdracht     : GEACCEPTEERD DOOR BEHEER
```

## Veelvoorkomende fouten

- **Technisch ontwerp niet bijwerken naar as-built**: tijdens de bouw veranderen vaak IP-adressen, poorten of schijfgroottes; zonder actualisatie klopt de documentatie direct niet meer.
- **Testen zonder vooraf vastgelegde acceptatiecriteria**: achteraf ontstaat discussie met de opdrachtgever over wanneer het systeem echt klaar is.
- **Gevoelige gegevens in documenten opnemen**: wachtwoorden, API-sleutels of herstelcodes horen in een beveiligde wachtwoordkluis en nooit in Word- of Markdown-bestanden.
- **Documentatie pas op de laatste dag over de schutting gooien**: betrek beheer al tijdens het ontwerp en plan een gezamenlijke kennissessie voor de livegang.

## Controle achteraf

Doorloop deze eindcontrole voordat je het project formeel sluit en het overdrachtsdossier archiveert.

```text safe
Eindcontrole projectdocumentatie:
1. Alle vijf documenttypen aanwezig met versienummer, datum en eigenaar.
2. Elke afwijking tijdens de bouw is verwerkt in het as-built document en de CMDB.
3. Monitoringalerts en eerste back-uphersteltest zijn aantoonbaar geslaagd.
4. Geen wachtwoorden of geheime sleutels in platte tekst aanwezig.
5. Handtekening of schriftelijk akkoord ontvangen van opdrachtgever en beheer.
```
