---
id: single-point-of-failure-spof-analyse
title: Single Point of Failure (SPOF) analyse uitvoeren
category: ontwerp
subcategory: continuiteit
description: Systematische methode en sjabloon om kritieke enkelvoudige uitvalpunten in netwerk-, server- en opslaglagen op te sporen en weg te nemen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [High Availability, Redundancy, Network Architecture, Storage]
tags: [spof, single point of failure, uitvalpunt, redundantie, high availability, ketenanalyse, risicoanalyse, uptime, continuiteit, infrastructuur, ontwerp]
wp: [P2-K1-W1, B1-K1-W1]
related: [failover-architectuur-actief-actief-passief, high-availability-beschikbaarheid-sla-rekenen, technische-risicoanalyse, netwerkontwerp-3-tier-collapsed-core]
status: practice
errorcodes: []
source: NIST SP 800-34 Contingency Planning Guide | https://csrc.nist.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Single Point of Failure (SPOF) analyse brengt elk onderdeel in kaart waarvan enkelvoudige uitval direct leidt tot stilstand van een IT-dienst. Je voert deze analyse uit tijdens de ontwerpfase van een nieuwe omgeving, bij een SLA-verhoging of na een grote storing om blinde vlekken in voeding, netwerk, compute en beheer op te lossen.

## Ketenanalyse per infrastructuurlaag

Loop bij een SPOF-analyse altijd de volledige keten van eindgebruiker tot opslag en facilitaire voorzieningen door. Schijnredundantie ontstaat wanneer twee servers wel geclusterd zijn, maar op dezelfde switch, PDU of glasvezelroute zijn aangesloten.

| Laag | Typische SPOF | Mitigatie (N+1 of 2N) | Restrisico na mitigatie |
| :--- | :--- | :--- | :--- |
| Facilitair | Enkele stroomgroep of enkelvoudige UPS | Dubbele voedingen op A- en B-feed (2N PDU + UPS) | Brand of koelingsuitval in dezelfde ruimte |
| WAN / Edge | Enkele ISP of beide lijnen via dezelfde geul | Dual-ISP via gescheiden graafroutes of 5G-back-up | BGP/DNS-routering foutief geconfigureerd |
| Netwerk | Enkele core-switch of firewall | Stack/MLAG switches en HA-firewallpaar | Firmwarebug in gedeelde control-plane |
| Compute | Standalone hypervisor of enkele VM | Hypervisorcluster met gedeelde of gerepliceerde opslag | Uitval door foutieve groepspolicy of script |
| Opslag | Enkele SAN-controller of RAID zonder hot-spare | Dual-controller SAN met multipath I/O (MPIO) | Logische corruptie of ransomware (vereist back-up) |
| Diensten / DNS | Enkele domeincontroller of interne DNS-server | Minimaal twee DC/DNS-servers op gescheiden hosts | Replicatiefout tussen Active Directory-nodes |

Gebruik onderstaand analysesjabloon om ketencomponenten per kritieke dienst vast te leggen en te beoordelen:

```yaml safe
dienst: Klantportaal en ERP (contoso.local)
vereiste_beschikbaarheid: "99,9%"
ketencomponenten:
  - id: COMP-01
    onderdeel: Core Switch SW-CORE-01
    laag: Netwerk
    is_spof: true
    impact_bij_uitval: Volledig verlies VLAN 10, 20 en 30
    maatregel: Tweede core-switch toevoegen met LACP/MLAG
    kostenindicatie: Middel
  - id: COMP-02
    onderdeel: Hypervisor HV-01 voeding
    laag: Facilitair
    is_spof: true
    impact_bij_uitval: Alle primaire VM's vallen direct uit bij PDU-storing
    maatregel: PSU-2 aansluiten op noodstroomrail PDU-B
    kostenindicatie: Laag
```

Op bestaande Linux- en Windows-servers controleer je snel of netwerk- en opslagpaden daadwerkelijk dubbel zijn uitgevoerd:

```powershell safe
# Controleer op Windows Server of NIC Teaming / SET en MPIO actief zijn
Get-NetLbfoTeam | Select-Object Name, TeamingMode, Status
Get-VMSwitch | Where-Object { $_.EmbeddedTeamingEnabled -eq $true } | Select-Object Name, NetAdapterInterfaceDescriptions
mpclaim -s -d
```

> [!VERIFIEER] Op Windows Server 2022 en 2025 wordt klassieke LBFO NIC Teaming niet meer ondersteund voor Hyper-V vSwitches; gebruik daar altijd Switch Embedded Teaming (`New-VMSwitch -EnableEmbeddedTeaming $true`).

Kies per gevonden SPOF bewust een maatregel en leg het besluit vast met een eigenaar: dubbel uitvoeren, snel vervangbaar maken (reserveonderdeel, garantie) of het restrisico accepteren. Gangbare redundantiepatronen:

| Patroon | Betekenis | Voorbeeld |
| --- | --- | --- |
| N+1 | Eén extra eenheid boven wat nodig is | Hypervisorcluster met één host reserve |
| 2N | Volledig dubbel, elk pad draagt alles | Twee voedingspaden A en B |
| Active-active | Beide delen werken tegelijk | Twee webservers achter een load balancer |
| Active-passive | Eén werkt, de ander neemt over bij uitval | Twee firewalls met failover |
| Koud reserveonderdeel | Onderdeel op de plank | Een reserveswitch |

Vergeet naast techniek de laag **mensen en proces**: één beheerder met alle kennis, één account met rechten of een onbekende procedure is ook een SPOF. Bereken tot slot de beschikbaarheid van de keten (bij een serieschakeling vermenigvuldig je de beschikbaarheden).

## Voorbeeld

Bij een keteninspectie van applicatieserver `SRV-APP-01.contoso.local` (`10.20.10.5`) en databaseserver `SRV-DB-01.contoso.local` (`10.20.20.10`) wordt gecontroleerd of netwerkpaden en opslagpaden echt redundant zijn aangesloten.

```text output
SPOF-KETENCONTROLE - Dienst: Orderverwerking (contoso.local)
================================================================================
Component              Pad A                  Pad B                  Status
--------------------------------------------------------------------------------
Firewall Edge          FW-01 (10.20.0.2)      FW-02 (10.20.0.3)      OK (VRRP)
Core Switching         SW-CORE-01             SW-CORE-01             SPOF GEVONDEN
Hypervisor Netwerk     HV-01 NIC1 (SW-01)     HV-01 NIC2 (SW-01)     SPOF GEVONDEN
SAN Multipath (DB)     Controller-A (iSCSI-1) Controller-B (iSCSI-2) OK (Active/Opt)
Voeding Rack R01       PDU-A (Groep 4)        PDU-A (Groep 4)        SPOF GEVONDEN
--------------------------------------------------------------------------------
Conclusie: 3 verborgen SPOF's. Beide NIC's en PSU's zitten op hetzelfde fysieke punt.
Actie: Herpatch NIC2 naar SW-02, plaats SW-CORE-02 en verplaats PSU-2 naar PDU-B.
```

## Veelvoorkomende fouten

- **Verborgen gedeelde afhankelijkheden negeren**: twee glasvezellijnen bij verschillende providers afnemen die buiten het pand door exact dezelfde mantelbuis of wijkcentrale lopen.
- **Redundantie verwarren met back-up**: een RAID-set of synchrone opslagmirror vangt schijfuitval op, maar kopieert een verwijderde database of ransomware-encryptie direct mee naar beide kanten.
- **Onvoldoende restcapaciteit bij uitval**: twee servers die normaal op 70% RAM-gebruik draaien vormen geen valide failover-paar, omdat één overgebleven server de gecombineerde pieklast van 140% niet aankan.
- **Beheer- en authenticatielaag vergeten**: wel redundante webservers bouwen, maar slechts één DNS-server, één NTP-bron of één certificaatautoriteit beschikbaar hebben.

## Controle achteraf

Voer na het wegwerken van de gevonden SPOF's een gecontroleerde fysieke of logische uitvaltest uit tijdens een onderhoudsvenster (bijvoorbeeld één netwerkkabel loskoppelen of één PDU uitschakelen). Controleer met monitoring en onderstaand Linux-commando of actieve bonds en multipaths foutloos op één pad blijven doorwerken:

```bash safe
cat /proc/net/bonding/bond0 | grep -E "Bonding Mode|MII Status|Slave Interface"
multipath -ll
```
---
id: failover-architectuur-actief-actief-passief
title: Failover-architectuur met actief-actief en actief-passief ontwerpen
category: ontwerp
subcategory: continuiteit
description: Architectuurkeuze en configuratiepatroon voor actief-actief en actief-passief clusters inclusief quorum, VIP-failover en split-brain-preventie.
kind: concept
platform: Linux / Windows Server 2022/2025
difficulty: gevorderd
tech: [Keepalived, HAProxy, VRRP, Pacemaker, Failover Clustering]
tags: [failover, actief-actief, actief-passief, active-active, active-passive, cluster, quorum, split-brain, vrrp, keepalived, load-balancing, vip]
wp: [P2-K1-W1, P2-K1-W2]
related: [single-point-of-failure-spof-analyse, high-availability-beschikbaarheid-sla-rekenen, disaster-recovery-plan-bcp-sjabloon, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: Red Hat Enterprise Linux High Availability Add-On Documentation | https://docs.redhat.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een dienst bij hardware- of software-uitval automatisch moet blijven draaien, kies je tussen een actief-passief of actief-actief failover-architectuur. Dit ontwerpconcept helpt je de juiste clustertopologie, sessieafhandeling en split-brain-beveiliging (quorum/fencing) te kiezen voor webservers, firewalls en databases.

## Vergelijking en architectuurkeuze

De keuze hangt vooral af van staatsafhankelijkheid (stateful versus stateless), licentievoorwaarden en toegestane omschakeltijd (RTO). Stateless webfrontends schalen eenvoudig actief-actief achter een loadbalancer, terwijl relationele databases meestal actief-passief draaien om schrijfconflicten te voorkomen.

| Kenmerk | Actief-Passief (Warm/Hot Standby) | Actief-Actief (Load Balanced / Clustered) |
| :--- | :--- | :--- |
| Verkeersverdeling | 100% op primaire node; secundaire node wacht | Verkeer wordt verdeeld over alle actieve nodes |
| Omschakeltijd (RTO) | Enkele seconden tot ~30 s (VIP + service-start) | Sub-seconde tot enkele seconden (healthcheck) |
| Benodigde overcapaciteit | Volledige standby-node (minimaal 50% idle bij 2 nodes) | Minimaal N+1 reservecapaciteit verspreid over nodes |
| Staatsbeheer / Data | Eenvoudiger: slechts één schrijvende node tegelijk | Complex: vereist sessiedeling (Redis) of multi-master lock |
| Licentiekosten | Vaak gunstiger bij cold/warm standby-clausules | Alle actieve kernen moeten volledig gelicentieerd zijn |
| Geschikt voor | SQL-databases, stateful firewalls, DHCP, bestandservers | Stateless web/API-servers, DNS, reverse proxies |

> [!VERIFIEER] Controleer bij commerciële databases (zoals Microsoft SQL Server en Oracle) altijd de actuele licentieregels; een "passieve" node waar leesacties of back-ups op draaien telt vrijwel altijd als volledig licentieplichtig.

### Voorbeeldconfiguratie VRRP (Actief-Passief VIP met Keepalived)

Met `keepalived` op twee Linux-reverse-proxies (`LB-01` en `LB-02`) verhuist één Virtual IP (`10.20.10.100`) automatisch zodra de healthcheck van HAProxy faalt of de primaire host wegvalt:

```text change
# /etc/keepalived/keepalived.conf op LB-01 (MASTER)
vrrp_script chk_haproxy {
    script "/usr/bin/killall -0 haproxy"
    interval 2
    weight -20
}

vrrp_instance VI_WEB {
    state MASTER
    interface ens192
    virtual_router_id 51
    priority 100
    advert_int 1
    authentication {
        auth_type PASS
        auth_pass SterkClusterWachtw00rd!
    }
    virtual_ipaddress {
        10.20.10.100/24
    }
    track_script {
        chk_haproxy
    }
}
```

Op `LB-02` gebruik je dezelfde configuratie met `state BACKUP` en `priority 90`. Voor stateful clusters (zoals Pacemaker of Windows Server Failover Clustering) voeg je altijd een derde stem (witness/quorum) toe zodat bij een netwerkbreuk tussen de nodes altijd een meerderheid (`> 50%` stemmen) aantoonbaar blijft.

## Voorbeeld

Tijdens een geplande failover-test van het HAProxy/Keepalived-paar in `contoso.local` wordt `LB-01` (`10.20.10.11`) gestopt en neemt `LB-02` (`10.20.10.12`) het VIP `10.20.10.100` over richting webservers `SRV-WEB-01` en `SRV-WEB-02`.

```text output
[23:10:02] LB-01.contoso.local: systemctl stop haproxy uitgevoerd
[23:10:04] Keepalived_vrrp[1842]: Script `chk_haproxy` failed, priority verlaagd van 100 naar 80
[23:10:05] LB-02.contoso.local: Ontvangen lagere priority (80 < 90), transitie BACKUP -> MASTER
[23:10:05] LB-02.contoso.local: Gratuitous ARP verzonden voor VIP 10.20.10.100 op ens192
--------------------------------------------------------------------------------
Client test vanaf 10.20.50.15:
  23:10:03 HTTP 200 OK (Backend: SRV-WEB-01 via LB-01)
  23:10:04 Timeout (1 pakket verloren tijdens VRRP-omschakeling)
  23:10:05 HTTP 200 OK (Backend: SRV-WEB-02 via LB-02)
Resultaat: Gemeten RTO = 1,8 seconden. Sessiestatus behouden in externe Redis-store.
```

## Veelvoorkomende fouten

- **Geen quorum of STONITH/fencing bij gedeelde opslag**: bij verlies van de heartbeat-verbinding denken beide nodes dat de ander dood is (split-brain) en schrijven ze gelijktijdig naar dezelfde LUN of database met dataverlies tot gevolg.
- **Lokale sessieopslag bij actief-actief webclusters**: ingelogde gebruikers verliezen hun sessie zodra de loadbalancer een vervolgverzoek naar de tweede webserver stuurt omdat sessies op de lokale schijf in plaats van Redis of database staan.
- **Preemptie ongewenst aan laten staan bij databases**: wanneer een herstelde primaire database automatisch de rol terugpakt (`preempt`), veroorzaakt dit onnodig een tweede korte onderbreking midden op de werkdag.
- **Switch-beveiliging blokkeert Gratuitous ARP of multicast**: VRRP-advertenties (`224.0.0.18`) of virtuele MAC-adressen worden door strikte port-security op de hypervisor-vSwitch of fysieke switch gedropt.

## Controle achteraf

Controleer op beide nodes welke server momenteel het Virtual IP bezit en valideer bij een Windows- of Linux-cluster of het quorum gezond is:

```bash safe
ip -br addr show dev ens192
journalctl -u keepalived -n 15 --no-pager
```
---
id: datacenter-serverruimte-fysieke-eisen-ontwerp
title: Fysieke eisen en inrichtingsontwerp voor serverruimte en datacenter
category: ontwerp
subcategory: infrastructuur
description: Richtlijnen en rekenwaarden voor klimaatbeheersing, rack-indeling, noodstroom (UPS), brandpreventie en fysieke toegangsbeveiliging van een serverruimte.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Datacenter, UPS, HVAC, Patchkast, Toegangscontrole]
tags: [datacenter, serverruimte, fysieke beveiliging, koeling, hvac, ashrae, ups, noodstroom, pdu, hot-aisle, cold-aisle, brandblussing, patchkast]
wp: [P2-K1-W1, B1-K1-W2, B1-K3-W1]
related: [single-point-of-failure-spof-analyse, capaciteitsplanning, technische-risicoanalyse, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: TIA-942 Telecommunications Infrastructure Standard for Data Centers | https://tiaonline.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een stabiele IT-omgeving begint bij een goed ingerichte serverruimte of colocatie-rack. Dit naslagartikel bundelt de fysieke ontwerpeisen voor temperatuur, luchtvochtigheid, stroomvoorziening, rackopbouw en toegangsbeveiliging bij het bouwen of auditen van een on-premises serverruimte.

## Fysieke normwaarden en ontwerpcriteria

Hanteer bij het opstellen van een programma van eisen voor een serverruimte de algemeen geaccepteerde richtlijnen (zoals ASHRAE voor klimaat en TIA-942 / Uptime Tier-principes voor opbouw):

| Domein | Ontwerpeis / Richtwaarde | Praktijktoelichting |
| :--- | :--- | :--- |
| Temperatuur (inlaat) | 18 °C tot 27 °C (streefwaarde 21-23 °C) | Meet aan de **voorzijde** (koude gang) van de racks, niet aan het plafond |
| Relatieve luchtvochtigheid | 40% tot 60% RV (dauwpunt 5,5-15 °C) | Te droog verhoogt kans op ESD (statische ontlading); te nat geeft condens |
| Luchtstroom & Racks | Cold-aisle / Hot-aisle + blindpanelen | Plaats 1U/2U blindplaten in lege posities tegen terugstroming van warme lucht |
| Noodstroom (UPS) | Minimaal 15-30 min autonomie bij 80% last | Voldoende tijd voor opstart noodaggregaat of geautomatiseerde graceful shutdown |
| Stroomverdeling | A- en B-feed op gescheiden groepen/fasen | Sluit elke dual-PSU server kruislings aan op PDU-A (links) en PDU-B (rechts) |
| Branddetectie & Blussing | VESDA-rookdetectie + blusgas (bijv. Novec/Inergen) | Gebruik **nooit** standaard poederblussers; poeder vreet printplaten onherstelbaar aan |
| Fysieke toegang | Badge/biometrie + bezoekerslog + deurcontact | Geen ramen, doorlopende bouwkundige wanden (ook boven systeemplafond) |
| Omgevingsmonitoring | Sensoren voor temp, RV, lekkage en rook | Koppel netwerksensoren via SNMPv3 of HTTPS aan centrale alerting |

> [!VERIFIEER] Controleer altijd het lokale Bouwbesluit (Besluit bouwwerken leefomgeving) en de polisvoorwaarden van de brandverzekeraar voor verplichte brandwerendheid (vaak EI 60) en keuringseisen (NEN 3140 / SCIOS Scope 10).

### Vermogens- en koelcapaciteit berekenen

Vrijwel al het opgenomen elektrisch vermogen van IT-apparatuur wordt omgezet in warmte. Tel bij het IT-vermogen circa 20-30% op voor UPS-verliezen en verlichting, en dimensioneer de koeling op N+1 (twee airco-units die elk zelfstandig de volledige warmtelast aankunnen).

```text safe
Basisformules capaciteitsberekening serverruimte:
1. schijnbaar vermogen (VA) = werkelijk vermogen (W) / power factor (typisch 0,9 voor moderne PSU's)
2. minimale koelcapaciteit (kW thermisch) ≈ totaal opgenomen vermogen (kW elektrisch) * 1,15 veiligheidsmarge
3. rack-indeling van onder naar boven:
   - U01-U06: Zware UPS-units en batterijpacks (laag zwaartepunt)
   - U07-U16: Opslagarrays (SAN/NAS) en zware blade/hypervisor-chassis
   - U17-U36: Standaard 1U/2U applicatieservers + kabelgoten
   - U37-U42: Top-of-Rack switches en patchpanelen (koper en glasvezel gescheiden)
```

Gebruik onderstaand SNMPv3-commando vanaf een beheerserver om te testen of de omgevingssensor en netwerk-UPS uitgelezen kunnen worden voor monitoring:

```bash safe
snmpget -v3 -l authPriv -u mon_ro -a SHA -A "AuthGeheim2026!" -x AES -X "PrivGeheim2026!" 10.20.99.10 1.3.6.1.4.1.318.1.1.1.2.2.1.0
```

## Voorbeeld

Voor de herinrichting van de MKB-serverruimte op locatie Utrecht (`contoso.local`, één 42U-rack `RACK-UTR-01` met sensor `10.20.99.10`) is onderstaande berekening en opleverstaat opgesteld.

```text output
OPLEVERINSPECTIE SERVERRUIMTE - Locatie Utrecht (RACK-UTR-01)
================================================================================
IT-belasting gemeten   : PDU-A = 1.650 W | PDU-B = 1.580 W | Totaal = 3.230 W
UPS-capaciteit         : 2x 5.000 VA (4.500 W per stuk, 2N opstelling) -> OK (72% bij uitval 1 feed)
Berekende autonomie    : 26 minuten bij volledige belasting (Shutdown-script start na 10 min)
Koeling (N+1 split)    : 2x 5,0 kW koelvermogen (Benodigd: 3,7 kW) -> OK (N+1 geborgd)
Klimaatmeting Cold-Aisle: 21,4 °C | 46% RV (Hot-Aisle uitlaat: 31,8 °C)
Open U-posities        : 0 open sleuven (alle vrije U's voorzien van blindpanelen)
Fysieke beveiliging    : Paslezer actief, deurcontact gekoppeld aan PRTG, lekkagekabel onder airco
Status                 : GOEDGEKEURD VOOR PRODUCTIE
```

## Veelvoorkomende fouten

- **Comfort-airco in plaats van computerruimtekoeling plaatsen**: een standaard kantoorairco is niet ontworpen om 24/7 op vollast te draaien, mist winterregeling bij vorst buiten en onttrekt te veel vocht aan de lucht.
- **UPS-capaciteit op tellen in VA zonder naar Watt te kijken**: een UPS van 3000 VA met power factor 0,7 levert maximaal 2100 W; een belasting van 2500 W veroorzaakt direct overbelasting bij stroomuitval.
- **Muren niet doortrekken boven het systeemplafond**: een zware kluisdeur met paslezer heeft geen zin als iemand op de gang een plafondplaat optilt en over de tussenwand de serverruimte inklimt.
- **Waterleidingen of condensafvoer boven het serverrack laten lopen**: monteer airco-binnenunits altijd zijwaarts van het rack met een lekbak en lekkagesensor op de vloer.

## Controle achteraf

Loop fysiek met een checklist langs het rack: controleer of elke server op zowel PDU-A als PDU-B is aangesloten, verifieer dat er geen losse kartonnen dozen in de serverruimte staan (brandgevaar en stof) en test de automatische shutdown-agent door een UPS-zelftest en alarmmelding naar de monitoringserver te sturen.
---
id: non-functional-requirements-iso25010-kwaliteit
title: Non-functional requirements (NFR's) opstellen volgens ISO/IEC 25010
category: ontwerp
subcategory: kwaliteit
description: Praktisch kader en sjabloon om vage kwaliteitswensen om te zetten in SMART meetbare non-functional requirements op basis van ISO/IEC 25010.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 25010, Software Quality, Infrastructure Design, SLA, Security]
tags: [nfr, non-functional requirements, iso 25010, kwaliteitseisen, niet-functionele eisen, smart, performance, security, betrouwbaarheid, onderhoudbaarheid, ontwerp, acceptatiecriteria]
wp: [B1-K1-W1, P2-K1-W1, P2-K1-W3]
related: [requirements-verzamelen, high-availability-beschikbaarheid-sla-rekenen, capaciteitsplanning, otap-straat-ontwikkel-test-acceptatie-productie]
status: official
errorcodes: []
source: ISO/IEC 25010 Product Quality Model | https://www.iso.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Functionele eisen beschrijven *wat* een systeem doet (bijvoorbeeld: een medewerker kan een factuur boeken), maar non-functional requirements (NFR's) bepalen *hoe goed, veilig en betrouwbaar* het systeem dat doet. Je gebruikt het ISO/IEC 25010 kwaliteitsmodel tijdens de ontwerpfase om vage klantwensen zoals "het systeem moet snel en veilig zijn" om te zetten in toetsbare acceptatiecriteria voor IT-infrastructuur en applicaties.

## ISO/IEC 25010 kenmerken voor IT-infrastructuur

Selecteer per project de relevante kwaliteitsattributen en maak elke eis SMART (met een exacte grenswaarde, meetmethode en conditie). Onderstaande tabel toont de belangrijkste kenmerken vertaald naar systeem- en netwerkbeheer:

| ISO 25010 Kenmerk | Deelaspecten | Slechte (vage) eis | Goede (toetsbare) NFR |
| :--- | :--- | :--- | :--- |
| Prestatie-efficiëntie | Tijdgedrag, middelengebruik, capaciteit | "De website moet snel laden" | API-responstijd is bij 500 gelijktijdige sessies voor 95% van de requests (p95) kleiner dan 300 ms |
| Betrouwbaarheid | Beschikbaarheid, fouttolerantie, herstelbaarheid | "De omgeving mag nooit uitvallen" | Maandbeschikbaarheid minimaal 99,9% (07:00-22:00), RPO maximaal 15 min, RTO maximaal 2 uur |
| Beveiliging | Vertrouwelijkheid, integriteit, authenticiteit | "Verbindingen moeten goed beveiligd zijn" | Uitsluitend TLS 1.3 en TLS 1.2 met AEAD-ciphers, MFA verplicht voor beheer en RBAC volgens least privilege |
| Onderhoudbaarheid | Modulariteit, aanpasbaarheid, testbaarheid | "Updates moeten makkelijk gaan" | OS-patching via Ansible zonder downtime door rolling reboot binnen 45 minuten in OTAP-straat |
| Uitwisselbaarheid / Compatibiliteit | Co-existentie, interoperabiliteit | "Moet koppelen met onze AD" | Authenticatie ondersteunt SAML 2.0 en OpenID Connect tegen Entra ID / ADFS |
| Overdraagbaarheid / Flexibiliteit | Installeerbaarheid, vervangbaarheid, schaalbaarheid | "Moet later kunnen meegroeien" | Horizontaal schaalbaar van 2 naar 6 applicatie-nodes zonder herontwerp van netwerk of opslag |

> [!VERIFIEER] In de herziene editie ISO/IEC 25010:2023 zijn enkele benamingen aangescherpt (zoals *Interaction capability* in plaats van *Usability*, *Flexibility* naast schaalbaarheid en toevoeging van *Safety* als negende hoofdcategorie); stem af welke editie jouw organisatie of oefenopdracht hanteert.

### Herbruikbaar NFR-sjabloon voor technisch ontwerp

Neem onderstaand gestructureerd blok op in je functioneel of technisch ontwerp (TO) zodat elk kwaliteitsaspect bij oplevering objectief afgetekend kan worden:

```yaml safe
project: Migratie Intern Klantportaal (contoso.local)
versie: "1.2"
non_functional_requirements:
  - id: NFR-PERF-01
    categorie: Prestatie-efficientie
    eis: Pagina- en API-verzoeken op https://portaal.contoso.local antwoorden binnen 250 ms (p95) bij 300 RPS.
    meetmethode: Geautomatiseerde loadtest vanaf acceptatiehost SRV-TEST-01 gedurende 15 minuten.
    prioriteit: Must
  - id: NFR-REL-01
    categorie: Betrouwbaarheid
    eis: Databasecluster (10.20.20.10 / 10.20.20.11) behaalt RPO <= 5 minuten en RTO <= 30 minuten bij uitval 1 node.
    meetmethode: Failover- en restoretest op acceptatieomgeving met tijdmeting in runbook.
    prioriteit: Must
  - id: NFR-SEC-01
    categorie: Beveiliging
    eis: Beheertoegang op VLAN 99 is uitsluitend bereikbaar vanaf jumpserver SRV-JMP-01 met SSH-sleutel + MFA.
    meetmethode: Poortscan vanaf gebruikers-VLAN 10 en inlogpoging zonder MFA.
    prioriteit: Must
```

## Voorbeeld

Bij de acceptatietest (FAT/SAT) op acceptatieserver `SRV-ACC-01.contoso.local` (`10.20.30.15`) worden de opgestelde NFR's geautomatiseerd nagelopen voordat het wijzigingsverzoek voor productie wordt goedgekeurd.

```text output
ACCEPTATIERAPPORT NFR-TOETSING - Project Klantportaal (contoso.local)
================================================================================
ID            Categorie              Eis / Normwaarde          Meting          Oordeel
--------------------------------------------------------------------------------
NFR-PERF-01   Prestatie-efficientie  p95 < 250 ms @ 300 RPS    184 ms          GESLAAGD
NFR-PERF-02   Middelengebruik        CPU < 75% tijdens piek    62% (SRV-ACC)   GESLAAGD
NFR-REL-01    Herstelbaarheid        RTO <= 30 min, RPO <= 5m  RTO 11m, RPO 0  GESLAAGD
NFR-SEC-01    Beveiliging (TLS)      Alleen TLS 1.2/1.3        TLS 1.1 actief  AFGEKEURD
NFR-SEC-02    Beheertoegang          Alleen via 10.20.99.5     Geblokkeerd     GESLAAGD
--------------------------------------------------------------------------------
Eindoordeel: NIET VRIJGEGEVEN VOOR PRODUCTIE (los eerst NFR-SEC-01 op in reverse proxy).
```

## Veelvoorkomende fouten

- **Niet-meetbare woorden gebruiken**: termen als "gebruiksvriendelijk", "toekomstbestendig", "snel" of "state-of-the-art" zijn niet te testen en leiden gegarandeerd tot discussie bij oplevering.
- **Gemiddelden gebruiken in plaats van percentielen**: een gemiddelde responstijd van 200 ms verbergt dat 5% van de klanten 8 seconden wacht; specificeer daarom altijd `p95` of `p99`.
- **Onrealistische 99,999% beschikbaarheid eisen zonder budget**: vijf negens staat slechts ~5 minuten downtime per jaar toe en vereist dure geografisch gescheiden actief-actief datacenters die voor een interne MKB-applicatie onbetaalbaar zijn.
- **NFR's pas achteraf bij de oplevering bedenken**: beveiliging (netwerksegmentatie, encryptie) en schaalbaarheid bepalen de basisarchitectuur en zijn achteraf veel duurder om in te bouwen.

## Controle achteraf

Controleer elke geformuleerde NFR op drie verplichte onderdelen voordat het ontwerpdocument ter goedkeuring naar de opdrachtgever gaat: een hard getal met eenheid, de conditie waaronder gemeten wordt (zoals aantal gebruikers of tijdsvenster) en het concrete commando of testrapport waarmee het resultaat bij acceptatie wordt bewezen:

```bash safe
# Voorbeeld acceptatietest voor NFR-SEC-01 (controleer dat TLS 1.1 geweigerd wordt)
curl -I --tlsv1.1 --tls-max 1.1 https://portaal.contoso.local
```
