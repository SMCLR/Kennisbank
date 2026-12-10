---
id: functioneel-vs-technisch-ontwerp-opstellen
title: Functioneel ontwerp (FO) en technisch ontwerp (TO) opstellen
category: ontwerp
subcategory: architectuur
description: Onderscheid maken tussen een functioneel ontwerp en technisch ontwerp en beide documenten gestructureerd uitwerken voor IT-infrastructuurprojecten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Markdown, Architecture, ITIL, Projectmanagement]
tags: [functioneel ontwerp, technisch ontwerp, FO, TO, functional design, technical design, architectuur, eisen, specificaties, infrastructuur, ontwerpdocument, acceptatiecriteria]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [requirements-verzamelen, technische-risicoanalyse, migratieplan-opstellen, otap-straat-ontwikkel-test-acceptatie-productie]
status: practice
errorcodes: []
source: ISO/IEC/IEEE 29148 Systems and software engineering | https://www.iso.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een **Functioneel Ontwerp (FO)** en **Technisch Ontwerp (TO)** vertalen klantwensen naar een bouwbare IT-oplossing. Je gebruikt deze splitsing bij nieuwe infrastructuurprojecten, migraties of grote wijzigingen zodat opdrachtgevers begrijpen *wat* er wordt opgeleverd (FO) en systeembeheerders exact weten *hoe* zij dit moeten inrichten (TO).

## Kernuitleg en documentstructuur

Het FO is geschreven in begrijpelijke taal voor de business en functioneel beheerders; het bevat geen IP-adressen, registernamen of CLI-commando's. Het TO vormt de blauwdruk voor engineers en vertaalt elke functionele eis naar concrete parameters, netwerkpoorten, servernamen en configuratiekeuzes.

| Kenmerk | Functioneel Ontwerp (FO) | Technisch Ontwerp (TO) |
| :--- | :--- | :--- |
| **Hoofdvraag** | *Wat* moet het systeem doen en voor *wie*? | *Hoe* wordt het systeem technisch gebouwd? |
| **Doelgroep** | Opdrachtgever, projectleider, key-users, security officer | Systeembeheerders, netwerkengineers, cloud-architecten |
| **Inhoud** | Processen, gebruikersrollen, rechtenmatrix, SLA-eisen | Hostnames, VLAN's, sizing, OS-versies, firewallregels |
| **Taalgebruik** | Bedrijfsmatig en procesgericht, zonder diep technisch jargon | Concreet, reproduceerbaar en voorzien van exacte waarden |
| **Validatie** | Gebruikersacceptatietest (GAT / UAT) | Technische oplevertest (FAT / SAT) |

Gebruik onderstaand Markdown-sjabloon als basis om een traceerbare koppeling tussen FO-eisen en TO-specificaties vast te leggen:

```markdown safe
# Project: Centrale Bestandsopslag Contoso
Documentversie: 1.2 | Status: Definitief | Auteur: IT Engineering

## Deel 1 - Functioneel Ontwerp (Samenvatting)
- **FO-01 (Toegang):** Medewerkers van Verkoop hebben lees- en schrijfrechten op de afdelingsmap.
- **FO-02 (Beschikbaarheid):** De opslagomgeving is op werkdagen van 07:00 tot 19:00 ten minste 99,5% beschikbaar.
- **FO-03 (Herstel):** Verwijderde bestanden kunnen tot 14 dagen terug door de gebruiker zelf worden hersteld.

## Deel 2 - Technisch Ontwerp (Uitwerking)
- **TO-01 (Koppeling FO-01):**
  - DFS-pad: `\\contoso.local\dfs\Verkoop` verwijzend naar `\\SRV-FS01.contoso.local\Verkoop$`
  - NTFS-rechten: Groep `DL_FS_Verkoop_RW` krijgt Modify; `GG_Afd_Verkoop` is lid van deze groep (AGDLP).
- **TO-02 (Koppeling FO-02):**
  - VM-sizing `SRV-FS01`: Windows Server 2022 Standard, 4 vCPU, 16 GB RAM, VMware HA ingeschakeld.
- **TO-03 (Koppeling FO-03):**
  - Volume Shadow Copies (VSS) op schijf `D:` (2 TB ReFS) elke werkdag om 08:00 en 13:00 uur, retentie 14 dagen.
```

> [!VERIFIEER] Controleer vooraf welk projectraamwerk de organisatie hanteert (zoals PRINCE2, Agile/Scrum of TOGAF). In Agile-trajecten worden FO-onderdelen vaak vastgelegd als Epics en User Stories met acceptatiecriteria in plaats van één statisch document.

In de praktijk heet het FO ook wel *high level design* (HLD) en het TO *low level design* (LLD); de grens verschilt per organisatie. Werk in deze volgorde: eerst het Programma van Eisen (PvE) accorderen, dan het FO, dan het TO. Een TO schrijven zonder geaccordeerd FO leidt tot herwerk. Leg keuzes met alternatieven vast in ontwerpbeslissingen (ADR's) en houd getallen en namen (zoals het IP-plan) op één plek, zodat dubbele bronnen niet uit de pas lopen.

Een TO bevat doorgaans: architectuuroverzicht, servers en VM's (naam, rol, sizing, OS-versie), netwerk (VLAN's, IP-plan, firewallregels, DNS, DHCP), identiteit en toegang, opslag en back-up, beveiliging en hardening, monitoring, installatie- of scriptverwijzingen, testresultaten en de ADR-lijst.

## Voorbeeld

In dit voorbeeld controleert een engineer een opgeleverde traceerbaarheidsmatrix (Requirements Traceability Matrix) waarmee voor de stuurgroep wordt aangetoond dat elke FO-eis in het TO en testplan is afgedekt.

```text output
Project: Vervanging Fileserver Contoso (PRJ-2026-04)
Controle Traceability Matrix FO -> TO -> Testscript
================================================================================
FO-ID   Eis (Kort)                 TO-Paragraaf   Component               Status
--------------------------------------------------------------------------------
FO-01   Afdelingsmap Verkoop       3.2 Opslag     SRV-FS01 (D:\Shares)    Gekoppeld
FO-02   Beschikbaarheid 99,5%      2.4 Cluster    CLU-HV01 (VMware HA)    Gekoppeld
FO-03   Zelfherstel 14 dagen       3.5 Back-up    VSS op Volume D:        Gekoppeld
FO-04   Toegang vanaf thuiswerk    4.1 Netwerk    VPN-GW01 (Split Tunnel) Gekoppeld
================================================================================
Resultaat: 4 van 4 functionele eisen volledig herleidbaar naar technisch ontwerp.
```

## Veelvoorkomende fouten

- **Technische keuzes verstoppen in het FO:** In het FO al vastleggen dat er een specifieke VLAN-ID of Windows-registerwaarde nodig is, waardoor de opdrachtgever het document niet kan beoordelen en engineers ontwerpruimte verliezen.
- **Geen traceerbaarheid tussen FO en TO:** Eisen in het FO krijgen geen unieke code (`FO-01`), waardoor tijdens de bouw niemand opmerkt dat een gevraagde functie ontbreekt in het TO.
- **Vage termen zonder meetbare waarden:** Woorden als "snel", "veilig" of "voldoende schijfruimte" gebruiken in plaats van concrete cijfers zoals `2 TB opslag`, `TLS 1.3` of `RPO van 4 uur`.
- **Beheer- en beveiligingsaspecten vergeten:** Alleen het primaire pad ("happy flow") beschrijven en zaken als back-up, logging, firewallpoorten en naamconventies weglaten uit het TO.
- **TO niet bijwerken na de bouw:** Werk het TO bij tot een *as built*-versie met versienummer en datum, anders klopt de documentatie na oplevering niet meer.

## Controle achteraf

Voer vóór de formele goedkeuring (sign-off) een peer-review uit met een collega-systeembeheerder die niet bij het schrijven betrokken was. Hanteer deze checklist:

```text safe
[ ] Elke eis uit het FO heeft een uniek ID en verwijst naar minstens één sectie in het TO.
[ ] Het FO bevat geen wachtwoorden, interne IP-schema's of commando's en is leesbaar voor niet-techneuten.
[ ] Een engineer kan op basis van het TO de omgeving bouwen zonder aanvullende mondelinge uitleg.
[ ] Netwerkstromen vermelden bron-subnet, doel-subnet, protocol en poortnummer (bijv. TCP 445).
```

---
id: netwerksegmentatie-ontwerp-vlans-zones
title: Netwerksegmentatie ontwerpen met VLAN's en beveiligingszones
category: ontwerp
subcategory: netwerk
description: Een bedrijfsnetwerk opdelen in logische VLAN's en firewallzones om broadcastverkeer te beperken en laterale beweging van aanvallers tegen te gaan.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IEEE 802.1Q, VLAN, Firewall, Routing, Zero Trust]
tags: [netwerksegmentatie, VLAN, security zones, DMZ, firewall, 802.1Q, inter-vlan routing, zero trust, broadcast domein, oost-west verkeer, gastnetwerk, microsegmentatie]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [vlan-subnetplan-vlsm, ip-adresplan-sjabloon, netwerkontwerp-3-tier-collapsed-core, technische-risicoanalyse]
status: practice
errorcodes: []
source: NIST SP 800-207 Zero Trust Architecture | https://csrc.nist.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerksegmentatie verdeelt een plat netwerk in geïsoleerde logische segmenten met behulp van **VLAN's (IEEE 802.1Q)** op laag 2 en **beveiligingszones** op een firewall op laag 3/4/7. Je past dit ontwerp toe om gevoelige systemen (zoals domeincontrollers en back-upservers) af te schermen van eindgebruikers, IoT-apparatuur en publiek bereikbare servers.

## Kernuitleg en zone-indeling

Alleen VLAN's aanmaken op een Layer-3 switch zonder ACL's of firewall ertussen isoleert uitsluitend broadcastverkeer, maar stopt geen aanvaller: de switch routeert immers standaard al het verkeer tussen de subnetten. In een veilig ontwerp eindigt de default gateway (SVI of subinterface) van kritieke VLAN's direct op een stateful firewall, gekoppeld aan een beveiligingszone met een **default-deny**-beleid.

| Zone | VLAN-ID | Subnet (Voorbeeld) | Systemen in segment | Standaard firewallbeleid |
| :--- | :--- | :--- | :--- | :--- |
| **MGMT** | `10` | `10.20.10.0/24` | Switches, hypervisors, iLO/iDRAC, `FW-01` | Alleen bereikbaar vanaf Jumpserver via SSH/HTTPS |
| **SERVERS** | `20` | `10.20.20.0/24` | `SRV-DC01`, `SRV-SQL01`, applicatieservers | Alleen specifieke poorten open vanuit `CLIENTS` |
| **CLIENTS** | `30` | `10.20.30.0/23` | Werkstations en zakelijke laptops | Uitgaand HTTPS/DNS en vereiste poorten naar `SERVERS` |
| **IOT-OT** | `40` | `10.20.40.0/24` | Printers, IP-camera's, gebouwbeheer | Geen toegang tot `SERVERS` of `MGMT`; streng gefilterd |
| **DMZ** | `50` | `10.20.50.0/24` | Reverse proxy `SRV-RP01`, publieke webservers | Geïsoleerd; nooit direct initiërend verkeer naar `LAN` |
| **GUEST** | `90` | `172.16.90.0/24` | Bezoekers-wifi | Uitsluitend internettoegang (TCP/UDP 53, 80, 443) |

Onderstaande configuratie toont een 802.1Q-trunk tussen core-switch `SW-CORE01` en firewall `FW-01`, waarbij het ongetagde verkeer naar een ongebruikt blackhole-VLAN (`999`) wordt gezet tegen VLAN-hopping:

```text change admin
! Configuratie op Cisco IOS-XE switch SW-CORE01
vlan 10
 name MGMT
vlan 20
 name SERVERS
vlan 30
 name CLIENTS
vlan 50
 name DMZ
vlan 999
 name NATIVE_UNUSED
 state suspend

interface GigabitEthernet1/0/1
 description UPLINK_NAAR_FW-01_TRUNK
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,50
 switchport nonegotiate
```

> [!VERIFIEER] De exacte syntaxis voor trunk- en zoneconfiguratie verschilt per fabrikant (zoals Cisco IOS-XE, Aruba AOS-CX, FortiGate of Palo Alto PAN-OS). Controleer daarnaast of de gekozen firewall voldoende doorvoersnelheid (inter-VLAN firewall throughput) heeft voor back-up- en opslagverkeer.

## Voorbeeld

Hieronder zie je een uitgewerkte firewallmatrix uit het netwerkontwerp voor `contoso.local` en de bijbehorende statuscontrole van de geconfigureerde trunkpoort op `SW-CORE01`.

```text output
SW-CORE01# show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/1     on               802.1q         trunking      999

Port        Vlans allowed on trunk
Gi1/0/1     10,20,30,50

Firewall-regelset FW-01 (Samenvatting Oost-West beleid):
ID   Bron-Zone   Doel-Zone   Doel-IP         Service          Actie   Log
101  CLIENTS     SERVERS     10.20.20.10     DNS/Kerberos/SMB ALLOW   Ja
102  CLIENTS     IOT-OT      10.20.40.15     TCP/9100 (Print) ALLOW   Nee
103  DMZ         SERVERS     10.20.20.25     TCP/8443 (API)   ALLOW   Ja
999  ANY         ANY         0.0.0.0/0       ANY              DENY    Ja
```

## Veelvoorkomende fouten

- **VLAN 1 als standaard en native VLAN laten staan:** Managementprotocollen en ongetagde frames lopen standaard over VLAN 1, wat het risico op onbedoelde koppelingen en double-tagging-aanvallen vergroot.
- **Inter-VLAN routing open op de core-switch zetten zonder filtering:** Als alle SVI-interfaces op de switch staan zonder ACL's of firewallzones, kan ransomware op één werkstation in `CLIENTS` nog steeds ongehinderd `SERVERS` bereiken.
- **Back-up- en beheerinterfaces in het gewone server-VLAN plaatsen:** Een gecompromitteerde applicatieserver kan dan rechtstreeks de iDRAC/iLO of back-uprepository aanvallen; plaats out-of-band beheer altijd in een apart `MGMT`-segment.
- **Asymmetrische routering tussen switch en firewall:** Verkeer gaat via een interne route heen en keert via de firewall terug, waardoor de stateful firewall sessies blokkeert omdat de TCP SYN nooit is gezien.

## Controle achteraf

Valideer na oplevering vanaf een testwerkstation in `CLIENTS` (`10.20.30.50`) of toegestane diensten werken en verboden zones daadwerkelijk geblokkeerd worden:

```powershell safe
# Moet slagen: HTTPS naar interne applicatieserver in SERVERS
Test-NetConnection -ComputerName 10.20.20.25 -Port 443

# Moet falen (TcpTestSucceeded : False): SSH naar switch-management in MGMT
Test-NetConnection -ComputerName 10.20.10.2 -Port 22
```

---
id: identity-access-management-ontwerp-rbac-abac
title: Identity & Access Management (IAM) ontwerpen met RBAC en ABAC
category: ontwerp
subcategory: beveiliging
description: Toegangsbeheer structureren volgens het least-privilege-principe door Role-Based Access Control (RBAC) en Attribute-Based Access Control (ABAC) te combineren.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Active Directory, Microsoft Entra ID, RBAC, ABAC, Conditional Access]
tags: [IAM, identity and access management, RBAC, ABAC, least privilege, AGDLP, autorisatiematrix, rechtenbeheer, conditional access, joiner mover leaver, zero trust, attributen]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [active-directory-forest-domein-ou-ontwerp, avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, functioneel-vs-technisch-ontwerp-opstellen]
status: practice
errorcodes: []
source: NIST SP 800-162 Guide to Attribute Based Access Control | https://csrc.nist.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een **Identity & Access Management (IAM)**-ontwerp bepaalt hoe identiteiten (medewerkers, externen en service-accounts) gedurende hun levenscyclus toegang krijgen tot applicaties en data. Je gebruikt **RBAC** en **ABAC** om het *least-privilege*-principe af te dwingen en handmatige rechtenwildgroei per individuele gebruiker te voorkomen.

## Kernuitleg: RBAC versus ABAC

Bij **Role-Based Access Control (RBAC)** wijs je rechten toe aan een bedrijfsrol (zoals *Financieel Medewerker* of *Servicedesk Niveau 1*) in plaats van aan een persoon. Bij **Attribute-Based Access Control (ABAC)** wordt toegang dynamisch berekend op basis van eigenschappen (attributen) van de gebruiker, de bron en de context, zoals apparaatstatus, locatie of datacategorie. In moderne omgevingen combineer je beide: RBAC voor de basisrechten en ABAC (bijvoorbeeld via Conditional Access) als contextfilter.

| Eigenschap | RBAC (Rolgebaseerd) | ABAC (Attribuutgebaseerd) |
| :--- | :--- | :--- |
| **Beslisbasis** | Lidmaatschap van een functiegroep of rol | Evaluatie van gebruikers-, resource- en omgevingsattributen |
| **Beheerlast bij groei** | Kans op *role explosion* bij veel uitzonderingen | Minder groepen nodig, maar complexere beleidsregels |
| **Auditbaarheid** | Zeer overzichtelijk via vaste autorisatiematrix | Lastiger vooraf te overzien zonder beleids-simulator |
| **Praktijkvoorbeeld** | Groep `Rol_HR_Adviseur` krijgt leestoegang op HR-portaal | Alleen toegang als `Department == HR` én `DeviceCompliant == True` |

In Windows- en hybride omgevingen vertaal je RBAC naar het **AGDLP-model** (Accounts -> Global Groups -> Domain Local Groups -> Permissions), aangevuld met een gestructureerd **Joiner-Mover-Leaver (JML)**-proces vanuit het HR-systeem:

```yaml safe
# Voorbeeld IAM-beleidsdefinitie (Hybride RBAC + ABAC voor Contoso)
rol: Financieel_Controller
bron_autoriteit: HR-systeem (AFAS / Workday)
rbac_toewijzing:
  rolgroep_globaal: GG_Rol_Financieel_Controller
  rechten_groepen_lokaal:
    - DL_App_ExactOnline_Schrijf
    - DL_FS_Financien_RW
abac_voorwaarden:
  gebruiker_attribuut: accountEnabled == true && mfaRegistered == true
  apparaat_attribuut: deviceOwnership == "Company" && isCompliant == true
  omgeving_attribuut: namedLocation in ["Kantoor_NL", "VPN_Contoso"]
levenscyclus:
  mover_actie: Verwijder oude GG_Rol_* groepen direct bij afdelingswissel
  leaver_actie: Schakel account uit op uitdienstdatum 17:00 en trek sessietokens in
```

> [!VERIFIEER] Geavanceerde ABAC-functies zoals dynamische groepen, Microsoft Entra ID Governance (Access Reviews) en Conditional Access op apparaatstatus vereisen doorgaans aanvullende licenties (zoals Entra ID P1 of P2). Controleer de aanwezige licenties vóór je het ontwerp vaststelt.

## Voorbeeld

Onderstaand PowerShell-voorbeeld controleert in `contoso.local` of de rechtenketen voor de financiële share netjes volgens het RBAC/AGDLP-ontwerp verloopt zonder directe gebruikerstoewijzingen, gevolgd door de verwachte uitvoer.

```powershell safe
Get-ADGroupMember -Identity "DL_FS_Financien_RW" | Select-Object Name, objectClass
Get-ADGroupMember -Identity "GG_Rol_Financieel_Controller" | Select-Object SamAccountName, Name
```

```text output
Name                         objectClass
----                         -----------
GG_Rol_Financieel_Controller group

SamAccountName Name
-------------- ----
j.ansen        Jan Jansen
s.devries      Sanne de Vries
```

## Veelvoorkomende fouten

- **Kopiëren van rechten van een collega ("geef dezelfde rechten als Piet"):** Hierdoor stapelen medewerkers bij interne functiewissels (*Movers*) jarenlang oude rechten op (*privilege creep*).
- **Individuele gebruikers direct op mappen of databases zetten:** Wanneer een gebruiker uit dienst gaat of een map verhuist, wordt het onmogelijk om rechten centraal te auditen of op te schonen.
- **Beheer- en dagelijkse werkaccounts combineren:** Een systeembeheerder die met een Domain Admin-account e-mail leest en surft, vormt bij phishing direct een kritiek risico voor het hele domein; scheid altijd `adm_`-accounts van gewone gebruikersaccounts.
- **Geen periodieke Access Reviews inrichten:** Tijdelijke projectgroepen en accounts van ingehuurde externen blijven oneindig actief omdat er geen verloopdatum of kwartaalcontrole door de data-eigenaar in het ontwerp zit.

## Controle achteraf

Controleer na inrichting met de eigenaar van de data of de autorisatiematrix klopt en spoort afwijkende directe NTFS-toewijzingen op de fileserver `SRV-FS01` op:

```powershell safe
# Toon ACL-regels op een afdelingsmap die NIET via een DL_-rechten-groep lopen
(Get-Acl -Path "\\SRV-FS01.contoso.local\Financien$").Access |
    Where-Object { $_.IdentityReference -notmatch "^CONTOSO\\(DL_|SYSTEM|Administrators)" } |
    Select-Object IdentityReference, FileSystemRights, IsInherited
```

---
id: active-directory-forest-domein-ou-ontwerp
title: Active Directory forest-, domein- en OU-structuur ontwerpen
category: ontwerp
subcategory: directory-services
description: Een schaalbare en veilige Active Directory Domain Services (AD DS) indeling ontwerpen voor forests, domeinen, sites en Organizational Units (OU's).
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, Group Policy, DNS, Kerberos, Windows Server]
tags: [Active Directory, AD DS, forest, domein, organizational unit, OU ontwerp, GPO, delegatie, tiering model, DNS naamgeving, split-brain DNS, Windows Server]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W3]
related: [identity-access-management-ontwerp-rbac-abac, netwerksegmentatie-ontwerp-vlans-zones, backup-herstelprocedure, disaster-recovery-plan-bcp-sjabloon]
status: practice
errorcodes: []
source: Microsoft Windows Server Active Directory Design Guide | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/ad-ds-design-guide | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een doordacht **Active Directory (AD DS)**-ontwerp bepaalt de beveiligingsgrenzen, DNS-naamruimte, replicatie en het groepsbeleid van een Windows-infrastructuur. Je stelt dit ontwerp op bij de bouw van een nieuw domein, een herstructurering of een fusie, omdat fundamentele keuzes zoals de forest-rootnaam achteraf nauwelijks zonder volledige migratie te wijzigen zijn.

## Kernuitleg: Forest, Domein en OU-hiërarchie

In Active Directory vormt het **forest** (en niet het domein) de harde beveiligingsgrens (*security boundary*). Voor 95% van de MKB- en enterprise-organisaties heeft een **enkel forest met een enkel domein** de voorkeur: meerdere domeinen verhogen de beheerlast en het aantal domeincontrollers aanzienlijk, zonder extra beveiliging te bieden. Gebruik voor de DNS-naam altijd een officieel geregistreerd subdomein zoals `ad.contoso.nl` of `corp.contoso.com` (nooit `.local` of een los enkel woord).

**Organizational Units (OU's)** ontwerp je uitsluitend voor twee doelen: **delegatie van beheer** (bijvoorbeeld servicedesk mag wachtwoorden resetten) en **koppeling van Group Policy Objects (GPO's)** — niet om een organogram na te tekenen dat elk jaar verandert. Scheid beheerlagen daarnaast volgens het **Tier-model** (Tier 0 voor AD/PKI, Tier 1 voor servers, Tier 2 voor werkstations).

| AD-onderdeel | Functie in het ontwerp | Richtlijn / Best practice |
| :--- | :--- | :--- |
| **Forest** | Harde beveiligings- en schemagrens | Één forest, tenzij strikte juridische of autonome scheiding vereist is |
| **Domein** | Replicatie- en wachtwoordbeleidsgrens | Één domein met Fine-Grained Password Policies (PSO) voor uitzonderingen |
| **AD Sites** | Fysieke netwerktopologie en replicatie | Maak per vestiging/subnet een Site aan zodat clients een lokale DC kiezen |
| **Top-level OU's** | Scheiding van beheerrechten en GPO's | Indelen op beheerlaag (`_Tier0`, `_Tier1`, `_Tier2`) en objecttype |
| **Standaard containers** | Opvangbak nieuwe objecten (`Users`, `Computers`) | Kunnen geen GPO's krijgen; omleiden met `redircmp` en `redirusr` |

Met het onderstaande PowerShell-script bouw je een schone, op tiering gebaseerde OU-structuur op een nieuwe domeincontroller met tegen verwijdering beschermde OU's:

```powershell change admin
Import-Module ActiveDirectory
$DomainDN = (Get-ADDomain).DistinguishedName

# Hoofd-OU's aanmaken voor Tier-scheiding en standaardobjecten
$RootOUs = @("Tier0_Admin", "Tier1_Servers", "Tier2_Workstations", "Org_Users", "Quarantine")
foreach ($OU in $RootOUs) {
    New-ADOrganizationalUnit -Name $OU -Path $DomainDN -ProtectedFromAccidentalDeletion $true
}

# Sub-OU's onder Tier1_Servers en Org_Users aanmaken
$ServerSubOUs = @("Application", "Database", "FilePrint", "Member_Staging")
foreach ($Sub in $ServerSubOUs) {
    New-ADOrganizationalUnit -Name $Sub -Path "OU=Tier1_Servers,$DomainDN" -ProtectedFromAccidentalDeletion $true
}

$UserSubOUs = @("Employees", "Externals", "ServiceAccounts", "Disabled_Accounts")
foreach ($Sub in $UserSubOUs) {
    New-ADOrganizationalUnit -Name $Sub -Path "OU=Org_Users,$DomainDN" -ProtectedFromAccidentalDeletion $true
}

# Nieuwe computerobjecten standaard in Quarantine plaatsen voor gecontroleerde inrichting
redircmp "OU=Quarantine,$DomainDN"
```

> [!VERIFIEER] Controleer het vereiste Forest en Domain Functional Level. Windows Server 2025 introduceert een nieuw functional level (`Windows2025Domain` / 32k database page size optie), terwijl Windows Server 2016 t/m 2022 allemaal functional level `Windows2016Domain` als hoogste niveau delen.

## Voorbeeld

Hieronder zie je het overzicht van de aangemaakte OU-boom en de geconfigureerde AD Sites op domeincontroller `SRV-DC01.ad.contoso.nl` (ter illustratie in testlab `contoso.local` vaak gesimuleerd, maar in productie op een geregistreerd subdomein).

```text output
PS C:\> Get-ADOrganizationalUnit -Filter * | Select-Object DistinguishedName

DistinguishedName
-----------------
OU=Domain Controllers,DC=ad,DC=contoso,DC=nl
OU=Tier0_Admin,DC=ad,DC=contoso,DC=nl
OU=Tier1_Servers,DC=ad,DC=contoso,DC=nl
OU=Application,OU=Tier1_Servers,DC=ad,DC=contoso,DC=nl
OU=Database,OU=Tier1_Servers,DC=ad,DC=contoso,DC=nl
OU=FilePrint,OU=Tier1_Servers,DC=ad,DC=contoso,DC=nl
OU=Member_Staging,OU=Tier1_Servers,DC=ad,DC=contoso,DC=nl
OU=Tier2_Workstations,DC=ad,DC=contoso,DC=nl
OU=Org_Users,DC=ad,DC=contoso,DC=nl
OU=Employees,OU=Org_Users,DC=ad,DC=contoso,DC=nl
OU=Externals,OU=Org_Users,DC=ad,DC=contoso,DC=nl
OU=ServiceAccounts,OU=Org_Users,DC=ad,DC=contoso,DC=nl
OU=Disabled_Accounts,OU=Org_Users,DC=ad,DC=contoso,DC=nl
OU=Quarantine,DC=ad,DC=contoso,DC=nl
```

## Veelvoorkomende fouten

- **Een `.local`-domein of het kale hoofddomein kiezen:** `.local` botst met mDNS/Bonjour en ondersteunt geen publieke TLS-certificaten; het kale hoofddomein (`contoso.nl`) dwingt tot complex split-brain DNS-beheer voor de publieke website. Gebruik altijd een subdomein zoals `ad.contoso.nl`.
- **Diep geneste OU-bomen per afdeling en kamer bouwen:** Een structuur van 7 lagen diep maakt GPO-overerving onoverzichtelijk en dwingt tot het continu verplaatsen van accounts bij kleine reorganisaties.
- **Slechts één domeincontroller ontwerpen per domein:** Zonder minimaal twee gescheiden domeincontrollers (`SRV-DC01` en `SRV-DC02` op aparte fysieke hosts) leidt een defecte VM of patchronde direct tot een volledige authenticatiestoring.
- **AD Sites and Services vergeten in te richten:** Als IP-subnetten (`10.20.30.0/23`) niet aan een AD Site gekoppeld zijn, authenticeren werkstations willekeurig bij een domeincontroller aan de andere kant van een trage WAN- of VPN-verbinding.

## Controle achteraf

Voer op beide domeincontrollers na oplevering van het AD-ontwerp een gezondheidscontrole uit op replicatie, DNS-registratie en bescherming tegen per ongeluk verwijderen:

```powershell safe
# Controleer AD-gezondheid en replicatiestatus
dcdiag /q
repadmin /replsummary

# Controleer of alle OU's beschermd zijn tegen per ongeluk verwijderen (moet leeg zijn)
Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion |
    Where-Object { -not $_.ProtectedFromAccidentalDeletion }
```
