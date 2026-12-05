---
id: ontwerp-cloud-finops-kostenbeheersing-reserveringen
title: Cloud FinOps kostenbeheersing en reserveringen
category: ontwerp
subcategory: Cloudontwerp
description: Gestructureerd ontwerp voor cloudkostenbeheer met tagging, budgetalerts, rightsizing en reserveringen.
kind: reference
platform: Microsoft Azure / AWS / Platformonafhankelijk
difficulty: gemiddeld
tech: [FinOps, Azure Cost Management, Reserved Instances, Savings Plans, Tagging]
tags: [finops, cloudkosten, kostenbeheersing, reserved instances, savings plans, rightsizing, tagging, budget, azure, aws, kostenallocatie, cloudbeheer]
wp: [P2-K1-W1, P2-K1-W2, B1-K1-W2]
related: [capaciteitsplanning, requirements-verzamelen, monitoring-alerting-ontwerp, ontwerp-acceptatiecriteria-definition-of-done-infra]
status: practice
errorcodes: []
source: FinOps Foundation Framework | https://www.finops.org/framework/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpprincipe bij het opzetten of optimaliseren van een cloudomgeving om variabele uitgaven voorspelbaar, toewijsbaar en beheersbaar te houden. Cloud FinOps verbindt techniek, financiën en beheer zodat capaciteit aansluit op het werkelijke verbruik in plaats van piekschattingen.

## FinOps-fasen en afrekenmodellen

Een werkbaar FinOps-ontwerp volgt drie terugkerende fasen: **Inform** (inzicht via tags en budgetten), **Optimize** (rightsizing en reserveringen) en **Operate** (beleid afdwingen via automatisering). Kies per workload het passende afrekenmodel:

| Afrekenmodel | Geschikt voor | Typische besparing | Flexibiliteit | Risico |
| --- | --- | --- | --- | --- |
| Pay-as-you-go (On-Demand) | Tijdelijke tests, onvoorspelbare pieken | 0% (referentie) | Maximaal | Hoogste uurtarief bij 24/7 gebruik |
| Auto-shutdown / Scheduling | Ontwikkel- en test-VM's (kantooruren) | 50% tot 70% | Hoog | Vereist vaste werktijden |
| Compute Savings Plan (1 of 3 jaar) | Stabiele basislast met wisselende VM-families | 20% tot 65% | Gemiddeld | Vaste uurverplichting per termijn |
| Reserved Instance (1 of 3 jaar) | Voorspelbare 24/7 servers en databases | 30% tot 72% | Laag | Onderbenutting bij wijzigende architectuur |
| Spot / Preemptible | Batchverwerking, stateless workers | 60% tot 90% | Laag (onderbreekbaar) | Kan plots worden teruggegeven |

> [!VERIFIEER] Exacte kortingspercentages, annuleringsregels en uitwisselbaarheid van Reserved Instances en Savings Plans verschillen per cloudprovider en contractvorm (EA, MCA of CSP).

## Tagging-standaard en budgetcontrole

Zonder verplichte tags zijn kosten niet toe te rekenen aan afdelingen of applicaties. Leg de verplichte tags vast in het ontwerp en dwing ze af via cloudbeleid (zoals Azure Policy):

```yaml safe
finops_tagging_beleid:
  verplichte_tags:
    - naam: CostCenter
      voorbeeld: "CC-4100"
      doel: "Doorbelasting naar afdeling"
    - naam: Environment
      toegestane_waarden: ["dev", "tst", "acc", "prd"]
    - naam: Owner
      voorbeeld: "infra-team@contoso.local"
    - naam: Application
      voorbeeld: "erp-backend"
  budget_drempels:
    - percentage: 80
      type: "Actual"
      actie: "E-mail naar Owner en beheerteam"
    - percentage: 100
      type: "Forecasted"
      actie: "Escalatie naar IT-manager en review inplannen"
```

Controleer periodiek welke resources verplichte tags missen of overgedimensioneerd zijn met een uitleescommando:

```powershell safe
# Lijst Azure-resources zonder CostCenter-tag (alleen-lezen controle)
Get-AzResource | Where-Object { -not $_.Tags -or -not $_.Tags.ContainsKey("CostCenter") } |
    Select-Object Name, ResourceGroupName, ResourceType |
    Format-Table -AutoSize
```

## Voorbeeld

Maandelijks FinOps-overzicht voor de productieomgeving van `contoso.local`, inclusief rightsizing-advies voor applicatieserver `SRV-APP-01` (`10.20.10.5`):

```text output
=== Maandelijkse FinOps Review - Contoso Productie ===
Resourcegroep   : rg-contoso-prd
Budget (maand)  : EUR 2.500,00 | Actueel: EUR 2.180,00 (87%) | Prognose: EUR 2.410,00

Resource        SKU Huidig       Gem. CPU  Advies                    Besparing/mnd
--------------- ---------------- --------- ------------------------- -------------
SRV-APP-01      Standard_D4s_v5  14%       Rightsizen naar D2s_v5    EUR 72,00
SRV-SQL-01      Standard_E4s_v5  62%       1-jaar Reserved Instance  EUR 118,00
SRV-DEV-02      Standard_D2s_v5  8%        Auto-shutdown 19:00-07:00 EUR 46,00
disk-old-snap   Premium_LRS      n.v.t.    Losgekoppelde schijf      EUR 29,00
                                           Totaal potentieel/mnd:    EUR 265,00
```

## Veelvoorkomende fouten

- **Te vroeg reserveringen inkopen:** Een 3-jaars reservering kopen voordat workloads zijn ge-rightsized leidt tot betalen voor ongebruikte capaciteit.
- **Verweesde resources vergeten:** Na het verwijderen van een VM blijven managed disks, publieke IP-adressen en snapshots vaak doorlopen op de factuur.
- **Alleen op actueel verbruik alarmeren:** Als een alert pas afgaat bij 100% werkelijk verbruik, is het budget vaak al overschreden; stel daarom ook alerts in op prognose (`Forecasted`).
- **Inconsistente tagnamen gebruiken:** Variaties zoals `Costcenter`, `cost-center` en `CC` breken kostenrapportages; dwing vaste schrijfwijzen af via beleid.

## Controle achteraf

Verifieer na implementatie of het tagging-beleid actief is, alle budgetalerts zijn gekoppeld en de benutting van bestaande reserveringen boven 90% blijft:

```powershell safe
# Controleer ingestelde budgetten en actuele uitgaven
Get-AzConsumptionBudget | Select-Object Name, Amount, CurrentSpend, TimeGrain
```
---
id: ontwerp-documentatie-as-code-markdown-git-review
title: Documentatie als code met Markdown en Git-review
category: ontwerp
subcategory: Documentatiebeheer
description: Inrichting van versiebeheerde infrastructuurdocumentatie in Markdown met Git-branches en pull-request-reviews.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Markdown, Git, Pull Requests, YAML, CI-linting]
tags: [docs-as-code, documentatie, markdown, git, pull request, review, versiebeheer, ontwerpdocument, wiki, linting, samenwerken, beheerdocumentatie]
wp: [P2-K1-W1, B1-K1-W3, P2-K2-W2]
related: [wijzigingsbeheer-rfc-sjabloon, runbook-standaardprocedure-sop-sjabloon, otap-straat-ontwikkel-test-acceptatie-productie, ontwerp-acceptatiecriteria-definition-of-done-infra]
status: practice
errorcodes: []
source: Write the Docs Docs as Code | https://www.writethedocs.org/guide/docs-as-code/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Pas Documentatie als code (Docs-as-Code) toe wanneer infrastructuurontwerpen, netwerkplannen en runbooks actueel, herleidbaar en collegiaal getoetst moeten blijven. In plaats van losse Word-bestanden op een netwerkschijf beheer je tekstbestanden in Markdown met dezelfde Git-workflow als infrastructuurcode.

## Werkwijze en mappenstructuur

Elke aanpassing doorloopt vaste stappen zodat niemand direct en ongecontroleerd de geldende beheerdocumentatie overschrijft:

| Fase | Activiteit | Hulpmiddel | Resultaat |
| --- | --- | --- | --- |
| 1. Branch aanmaken | Nieuwe branch per wijziging of RFC | `git checkout -b` | Geïsoleerde werkversie |
| 2. Schrijven | Ontwerp of runbook bijwerken in Markdown | Teksteditor / IDE | Leesbare diff per regel |
| 3. Automatische check | Controle op opmaak, dode links en YAML | Markdownlint / CI | Consistente structuur |
| 4. Peer-review | Inhoudelijke controle door tweede beheerder | Pull Request (PR) | Traceerbaar akkoord |
| 5. Merge en publicatie | Samenvoegen naar `main` en HTML/PDF genereren | Git + CI/CD | Actuele bron van waarheid |

Kies een voorspelbare mappenstructuur in de repository:

```text safe
infra-docs/
  README.md
  architectuur/
    netwerk-mkb.md
    hybride-ad.md
  ontwerpen/
    rfc-2026-04-vlan-uitbreiding.md
  runbooks/
    backup-herstel-sql.md
  templates/
    pull_request_template.md
```

> [!VERIFIEER] De exacte configuratie van branch protection rules en verplichte statuschecks verschilt per Git-platform (GitHub, GitLab of Azure DevOps).

## Standaard Git-reviewflow en PR-checklist

Voer een documentatiewijziging altijd via een aparte branch uit en koppel het wijzigingsnummer aan de commit:

```bash change
# Maak een feature-branch aan vanaf de actuele main-branch
git checkout main
git pull --ff-only
git checkout -b docs/rfc-2026-04-srv01-ip

# Voeg wijzigingen toe en commit met heldere boodschap
git add architectuur/netwerk-mkb.md
git commit -m "docs(netwerk): IP-adres SRV-01 bijgewerkt na RFC-2026-04"
git push -u origin docs/rfc-2026-04-srv01-ip
```

Voeg een vaste checklist toe in `templates/pull_request_template.md` zodat elke reviewer dezelfde punten toetst:

```yaml safe
pr_review_checklist:
  inhoudelijk:
    - "Komen IP-adressen, hostnamen en VLAN-ID's overeen met de werkelijke configuratie?"
    - "Zijn wachtwoorden, API-sleutels of klantspecifieke geheimen weggelaten?"
  kwaliteit:
    - "Zijn alle gewijzigde commando's of tabellen gecontroleerd op typefouten?"
    - "Is het bijbehorende RFC- of ticketnummer vermeld in de commit of PR?"
```

## Voorbeeld

Uitvoer van een automatische validatie en reviewstatus op een pull request voor `contoso.local` (aanpassing van `SRV-01` naar `10.20.10.5`):

```text output
PR #42: docs(netwerk): IP-adres SRV-01 bijgewerkt na RFC-2026-04
Branch: docs/rfc-2026-04-srv01-ip -> main

[PASS] markdownlint   : 0 fouten in 1 gewijzigd bestand
[PASS] secret-scan    : geen gevoelige tokens aangetroffen
[PASS] link-check     : 6 interne verwijzingen geldig
[APPROVED] Reviewer   : j.bakker@contoso.local ("Gecontroleerd tegen DHCP-reservering 10.20.10.5")
Status                : Klaar voor merge naar main
```

## Veelvoorkomende fouten

- **Direct pushen naar `main`:** Zonder branch protection worden ongecontroleerde of onvolledige documenten direct de nieuwe standaard.
- **Gevoelige gegevens in Git opslaan:** Wachtwoorden, certificaten met privésleutels of echte klantgegevens horen nooit in een Git-repository, omdat de geschiedenis ze bewaart.
- **Binaire bestanden zonder bronbestand opnemen:** Alleen een `.png`-schema committen maakt wijzigen lastig; sla diagrammen als tekst op (zoals Mermaid) of bewaar het bronbestand mee.
- **Verouderde branches laten liggen:** Grote documentatiebranches die weken openstaan veroorzaken merge-conflicten; werk in kleine, frequente pull requests.

## Controle achteraf

Controleer na het samenvoegen of de lokale werkmap schoon is en of de laatste commit zichtbaar is in de historie van `main`:

```bash safe
git checkout main
git pull --ff-only
git log -n 3 --oneline
```
---
id: ontwerp-referentiearchitectuur-klein-mkb-netwerk
title: Referentiearchitectuur voor een klein MKB-netwerk
category: ontwerp
subcategory: Netwerkontwerp
description: Praktische blauwdruk voor een gesegmenteerd MKB-netwerk met VLAN-indeling, firewallzones, Wi-Fi en redundantie.
kind: reference
platform: Netwerk / Multi-vendor
difficulty: gemiddeld
tech: [VLAN, NGFW, DHCP, Wi-Fi, 802.1Q]
tags: [referentiearchitectuur, mkb, netwerkontwerp, vlan, segmentatie, firewall, subnetting, wifi, switch, gateway, topologie, bekabeling]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W1]
related: [vlan-subnetplan-vlsm, ip-adresplan-sjabloon, netwerkontwerp-3-tier-collapsed-core, ontwerp-referentiearchitectuur-hybride-ad-m365]
status: general
errorcodes: []
source: Cisco Small Business Network Design | https://www.cisco.com/c/en/us/solutions/small-business/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentiearchitectuur als uitgangspunt voor een kantoornetwerk van circa 10 tot 75 medewerkers op één locatie. Het ontwerp voorkomt een plat netwerk, beperkt de impact van malware door segmentatie en blijft overzichtelijk voor een klein beheerteam.

## Netwerkzones en VLAN-ontwerp

Segmenteer het verkeer functioneel met aparte VLAN's en subnetten, waarbij de Next-Generation Firewall (NGFW) als centrale default gateway en verkeersfilter dient (router-on-a-stick of L3-uplink):

| VLAN-ID | Naam | Subnet | Gateway | Doel en verkeersbeleid |
| --- | --- | --- | --- | --- |
| 10 | Management | `10.20.10.0/24` | `10.20.10.1` | Switches, AP-beheer, firewall-UI; alleen bereikbaar via beheer-werkstation/VPN |
| 20 | Servers | `10.20.20.0/24` | `10.20.20.1` | Lokale servers (AD, file, print); alleen noodzakelijke poorten vanaf VLAN 30 |
| 30 | Werkplekken | `10.20.30.0/24` | `10.20.30.1` | Bekabelde pc's en zakelijke Wi-Fi (`Contoso-Corp`); geen directe toegang tot VLAN 10 |
| 40 | Printers-IoT | `10.20.40.0/24` | `10.20.40.1` | Multifunctionals, VoIP of badgelezers; geen uitgaand internet tenzij strikt nodig |
| 50 | Gasten | `10.20.50.0/24` | `10.20.50.1` | Gast-Wi-Fi (`Contoso-Guest`); alleen HTTP/HTTPS/DNS naar internet, client isolation aan |

> [!VERIFIEER] Exacte CLI-commando's voor 802.1Q-trunks, native VLAN's en firewallregels verschillen per leverancier (zoals FortiGate, pfSense, UniFi, Cisco of Aruba).

## Logische topologie en basisregels

Koppel de firewall via een redundante link (LACP of failover-poort) aan de kern-switch, en sluit access-switches en PoE-accesspoints aan via 802.1Q-trunks:

```text safe
[ISP 1 Glasvezel] ----\
                       +--> [NGFW / Router] ===(802.1Q Trunk: VLAN 10,20,30,40,50)===> [Core PoE-Switch]
[ISP 2 4G/5G Backup] -/                                                                   |     |     |
                                                                           +--------------+     |     +---------------+
                                                                           v                    v                     v
                                                                     [SRV-01/NAS]       [Access-Switch]        [Wi-Fi Access Points]
                                                                      (VLAN 20)          (VLAN 30 / 40)         (SSID Corp=30, Guest=50)
```

Hanteer minimaal de volgende firewall-uitgangspunten bij oplevering:

```text safe
Firewall-beleid (default deny tussen alle VLAN's):
1. VLAN 30 -> VLAN 20 : Allow DNS (53), Kerberos/LDAP/SMB alleen naar SRV-01 (10.20.20.10)
2. VLAN 30 -> VLAN 40 : Allow printpoort (9100/IPP) naar printserver of specifieke printers
3. VLAN 50 -> RFC1918 : Explicit DENY (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
4. VLAN 50 -> WAN     : Allow 80/TCP, 443/TCP, 53/UDP naar externe DNS
5. VLAN 10 <- Admin   : Allow SSH/HTTPS uitsluitend vanaf beheer-IP of MFA-VPN
```

## Voorbeeld

Verificatietest vanaf een werkplek in VLAN 30 (`10.20.30.25`) richting bestandsserver `SRV-01.contoso.local` (`10.20.20.10`) en verboden beheerinterface (`10.20.10.2`):

```text output
Test 1 - Werkplek (10.20.30.25) -> SRV-01 SMB (10.20.20.10:445)
TcpTestSucceeded : True  (Toegestaan via regel Werkplek-naar-FileServer)

Test 2 - Werkplek (10.20.30.25) -> Switch Beheer (10.20.10.2:443)
TcpTestSucceeded : False (Geblokkeerd door default deny naar VLAN 10)

Test 3 - Gast (10.20.50.14) -> SRV-01 (10.20.20.10:445)
TcpTestSucceeded : False (Geblokkeerd door regel Guest-Deny-RFC1918)
```

## Veelvoorkomende fouten

- **VLAN 1 als beheer-VLAN behouden:** Standaard VLAN 1 is op vrijwel elke switch actief op alle poorten en verhoogt het risico op onbedoelde toegang tot netwerkapparatuur.
- **Allow-any-regels tussen VLAN's aanmaken:** Segmentatie zonder firewallfilters biedt geen echte beveiligingswinst tegen laterale verplaatsing van ransomware.
- **UPS-noodstroom vergeten in de patchkast:** Zonder kleine UPS vallen firewall, core-switch en internetverbinding direct uit bij een korte stroomdip.
- **Geen aparte DHCP-scope en DNS per zone:** Als gasten interne DNS-servers gebruiken, kunnen interne hostnamen lekken of ontstaan onnodige afhankelijkheden.

## Controle achteraf

Voer vanaf elk VLAN een gerichte poorttest uit om zowel toegestane als geblokkeerde verbindingen te bevestigen:

```powershell safe
# Test toegestane servertoegang en geblokkeerde managementtoegang vanaf werkplek
Test-NetConnection -ComputerName 10.20.20.10 -Port 445
Test-NetConnection -ComputerName 10.20.10.2 -Port 443
```
---
id: ontwerp-referentiearchitectuur-hybride-ad-m365
title: Referentiearchitectuur voor hybride Active Directory en Microsoft 365
category: ontwerp
subcategory: Identiteit en Cloud
description: Ontwerpblauwdruk voor een hybride identiteitsomgeving met on-premises AD DS, Microsoft Entra Connect en Microsoft 365.
kind: reference
platform: Windows Server 2022/2025 / Microsoft 365
difficulty: gevorderd
tech: [Active Directory, Microsoft Entra ID, Entra Connect, Microsoft 365, DNS]
tags: [hybride ad, active directory, entra id, entra connect, microsoft 365, password hash sync, sso, upn, referentiearchitectuur, identity, mfa, conditional access]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W2]
related: [ontwerp-referentiearchitectuur-klein-mkb-netwerk, migratieplan-opstellen, high-availability-beschikbaarheid-sla-rekenen, backup-herstelprocedure]
status: practice
errorcodes: []
source: Microsoft Entra Hybrid Identity Architecture | https://learn.microsoft.com/en-us/entra/architecture/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentiearchitectuur wanneer een organisatie lokale Active Directory Domain Services (AD DS) gebruikt voor interne servers en werkplekken, maar tegelijk clouddiensten zoals Exchange Online, SharePoint en Teams in Microsoft 365 wil aanbieden met één gebruikersidentiteit.

## Authenticatiemethode en kerncomponenten

Kies voor vrijwel alle MKB- en enterprise-omgevingen **Password Hash Synchronization (PHS)** met Seamless Single Sign-On. Dit biedt de hoogste beschikbaarheid omdat gebruikers ook bij een lokale internetstoring op Microsoft 365 kunnen blijven aanmelden:

| Component / Keuze | Aanbevolen ontwerp | Reden |
| --- | --- | --- |
| Domain Controllers | Minimaal 2 DC's (`DC-01`, `DC-02`) | Redundantie voor AD DS, DNS en Kerberos |
| Authenticatiemethode | Password Hash Sync (PHS) | Geen on-premises single point of failure; ondersteunt cloud-MFA en Leak Detection |
| Synchronisatie | Entra Connect Sync + Staging-server (of Cloud Sync) | Snelle omschakeling bij uitval van de synchronisatieserver |
| UPN-suffix | Routeerbaar publiek domein (bijv. `contoso.nl`) | Voorkomt `.local`-aanmeldnamen in Microsoft 365 |
| Toegangsbeveiliging | Conditional Access + MFA + 2 break-glass accounts | Beschermt cloudidentiteiten zonder jezelf buiten te sluiten |

> [!VERIFIEER] Licentievereisten voor Microsoft Entra ID P1 of P2 (zoals Conditional Access en Self-Service Password Reset writeback) en ondersteuning van Entra Cloud Sync wijzigen regelmatig per Microsoft 365-abonnement.

## Architectuurschema en UPN-voorbereiding

Scheid synchronisatie en domeinbeheer bij voorkeur door Entra Connect op een aparte member server (`SRV-SYNC-01`) te plaatsen en een tweede server in staging-modus paraat te houden:

```text safe
[On-premises LAN - contoso.local]                        [Microsoft Cloud - contoso.nl]
+---------------------------------------+                +------------------------------------+
| DC-01 (10.20.10.5) <-> DC-02 (.10.6)  |                | Microsoft Entra ID                 |
|   AD DS / DNS / GPO                   |                |  - Conditional Access & MFA        |
|        |                              |   HTTPS 443    |  - Seamless SSO / PRT              |
|        v                              | -------------> |        |                           |
| SRV-SYNC-01 (Entra Connect Actief)    |   (uitgaand)   |        v                           |
| SRV-SYNC-02 (Entra Connect Staging)   |                | Exchange Online / Teams / Intune   |
+---------------------------------------+                +------------------------------------+
```

Controleer vóór de eerste synchronisatie of gebruikers nog een niet-routeerbare UPN (`.local`) gebruiken:

```powershell safe
# Inventariseer gebruikers met een niet-routeerbare .local UPN in AD DS
Get-ADUser -Filter "UserPrincipalName -like '*.local'" -Properties UserPrincipalName |
    Select-Object SamAccountName, UserPrincipalName, Enabled |
    Format-Table -AutoSize
```

## Voorbeeld

Uitvoer van de voorbereidingscontrole op `DC-01` (`10.20.10.5`) en statuscontrole op `SRV-SYNC-01` voor de koppeling tussen `contoso.local` en `contoso.nl`:

```text output
=== Hybride AD / Entra ID Statuscontrole ===
Domain Controller : DC-01.contoso.local (10.20.10.5)
UPN Suffixes      : contoso.local, contoso.nl (Geverifieerd in Entra ID)
Niet-gemigreerde .local UPN's : 0 actieve gebruikers

Entra Connect Host            : SRV-SYNC-01.contoso.local
SyncCycleEnabled              : True
StagingModeEnabled            : False (Actief)
AllowedSyncCycleInterval      : 00:30:00
Laatste Delta Sync            : Geslaagd (0 fouten, 148 objecten gesynchroniseerd)
```

## Veelvoorkomende fouten

- **Synchroniseren zonder OU-filtering:** Als alle OU's inclusief serviceaccounts en testaccounts worden gesynchroniseerd, vervuilt de Microsoft Entra-tenant onnodig.
- **Geen break-glass accounts inrichten:** Een foutieve Conditional Access-regel kan alle beheerders buitensluiten als er geen twee cloud-only noodaccounts zonder afhankelijkheid van lokale AD bestaan.
- **Entra Connect op een Domain Controller plaatsen zonder noodzaak:** Dit vergroot het aanvalsoppervlak van de DC en bemoeilijkt onderhoud en herstel.
- **Duplicate proxyAddresses of niet-geverifieerde UPN's negeren:** Synchronisatiefouten zorgen voor `.onmicrosoft.com`-adressen of dubbele cloudaccounts; gebruik vooraf Microsoft IdFix.

## Controle achteraf

Controleer na inrichting het synchronisatieschema en of de domeincontrollers gezond repliceren:

```powershell safe
# Controleer Entra Connect-synchronisatie op de sync-server
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, NextSyncCycleStartTimeInUTC
```
---
id: ontwerp-acceptatiecriteria-definition-of-done-infra
title: Acceptatiecriteria en Definition of Done voor infrastructuur
category: ontwerp
subcategory: Kwaliteitsborging
description: Sjabloon en meetbare kwaliteitseisen om infrastructuuropleveringen objectief te toetsen voor overdracht naar beheer.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Definition of Done, Acceptatietest, Beheeroverdracht, Kwaliteitsborging]
tags: [acceptatiecriteria, definition of done, dod, oplevering, kwaliteitsborging, acceptatietest, uat, fat, beheeroverdracht, ontwerp, projectoplevering, verificatie]
wp: [P2-K1-W3, P2-K2-W2, B1-K3-W2]
related: [requirements-verzamelen, ontwerp-documentatie-as-code-markdown-git-review, runbook-standaardprocedure-sop-sjabloon, wijzigingsbeheer-rfc-sjabloon]
status: practice
errorcodes: []
source: ISO/IEC/IEEE 29148 Systems and Software Engineering | https://www.iso.org/standard/72089.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik acceptatiecriteria en een Definition of Done (DoD) voordat een nieuwe server, netwerkwijziging of clouddienst in productie gaat. Hiermee voorkom je discussie achteraf over wanneer een opdracht echt klaar is en borg je dat beheer een veilige, gedocumenteerde omgeving overneemt.

## Verschil tussen acceptatiecriteria en Definition of Done

Beide instrumenten vullen elkaar aan tijdens het ontwerp en de oplevering:

| Aspect | Acceptatiecriteria | Definition of Done (DoD) |
| --- | --- | --- |
| Scope | Specifiek voor één oplevering, RFC of server | Generieke kwaliteitslat voor alle infrastructuuropleveringen |
| Voorbeeld | `SRV-APP-01` reageert binnen 200 ms op HTTPS 443 vanuit VLAN 30 | Backup getest, monitoring actief, CMDB bijgewerkt, runbook gereviewed |
| Opsteller | Opdrachtgever samen met IT-architect of beheerder | Beheerorganisatie of infrastructuurteam |
| Toetsmoment | Functionele en gebruikersacceptatietest (FAT / UAT) | Vóór vrijgave naar productie en overdracht naar beheer |

> [!VERIFIEER] Stem verplichte bewijsstukken (zoals een kwetsbaarheidsscan, DPIA of CAB-akkoord) altijd af op het geldende veranderbeleid en de SLA van de organisatie.

## Sjabloon voor infrastructuur-DoD en acceptatiecriteria

Neem dit sjabloon op in het technisch ontwerp of projectplan en vul elk criterium meetbaar in (SMART):

```yaml safe
oplevering:
  naam: "Uitrol applicatieserver SRV-APP-01"
  omgeving: "Productie (contoso.local)"
  rfc_nummer: "RFC-2026-18"

acceptatiecriteria:
  - id: AC-01
    eis: "Webapplicatie bereikbaar op https://app.contoso.local vanaf VLAN 30"
    meetmethode: "HTTP 200 statuscode en geldig TLS-certificaat"
  - id: AC-02
    eis: "Directe SMB- en RDP-toegang vanaf gastennetwerk VLAN 50 geblokkeerd"
    meetmethode: "Poorttest op 445/TCP en 3389/TCP geeft time-out of geweigerd"

definition_of_done:
  beveiliging:
    - "OS volledig gepatcht en hardening-baseline toegepast"
    - "Least-privilege rechten en MFA voor beheertoegang ingericht"
  continuiteit:
    - "Dagelijkse backup geconfigureerd én één proefherstel succesvol uitgevoerd"
    - "Monitoring en alerts (CPU, geheugen, schijf, service) actief en getest"
  documentatie_en_overdracht:
    - "IP-adres, hostname en afhankelijkheden vastgelegd in CMDB en Git-docs"
    - "Runbook voor herstart en storingsoplossing overgedragen aan servicedesk"
```

## Voorbeeld

Ingevuld opleververslag voor `SRV-APP-01.contoso.local` (`10.20.10.5`) vóór definitieve akkoordverklaring door de beheercoördinator:

```text output
=== Acceptatie- en DoD-controlelijst: SRV-APP-01 (10.20.10.5) ===
Code    Controlepunt                                  Bewijsstuk / Test         Status
------- --------------------------------------------- ------------------------- ------
AC-01   HTTPS 443 bereikbaar met geldig certificaat   Invoke-WebRequest = 200   PASS
AC-02   VLAN 50 geblokkeerd op poort 3389             Test-NetConnection False  PASS
DoD-01  Patchniveau en firewall-baseline              Scan 0 kritieke CVE's     PASS
DoD-02  Backup en proefherstel naar testmap           Restore-log 2026-12-01    PASS
DoD-03  Monitoring-alert getest (service stop)        Alert ontvangen in 45s    PASS
DoD-04  Documentatie en CMDB bijgewerkt               PR #58 gemerged           PASS

Conclusie: 6/6 onderdelen geslaagd - Vrijgegeven voor productie en beheeroverdracht.
```

## Veelvoorkomende fouten

- **Vage formuleringen opnemen:** Criteria zoals "de server moet snel en veilig zijn" zijn niet toetsbaar; benoem concrete waarden zoals responstijd, poortnummers en baseline-naam.
- **Alleen functionele werking testen:** Een applicatie die start maar geen backup of monitoring heeft, veroorzaakt later ongeziene incidenten in beheer.
- **Proefherstel overslaan:** Een geslaagde backuptaak garandeert niet dat herstel werkt; eis aantoonbaar proefherstel in de DoD.
- **Acceptatie pas achteraf opstellen:** Als criteria pas na de bouw worden bedacht, sluiten ze niet aan op de oorspronkelijke opdrachtgever-eisen en ontstaat meerwerk.

## Controle achteraf

Leg het volledig ingevulde testrapport met datum, namen van tester en goedkeurder en bijbehorende logbestanden vast bij de RFC, en voer één laatste snelle smoke-test uit op de hoofdfunctie:

```powershell safe
# Snelle smoke-test op bereikbaarheid en TLS-status van de opgeleverde dienst
Invoke-WebRequest -Uri "https://app.contoso.local/health" -UseBasicParsing |
    Select-Object StatusCode, StatusDescription
```
