---
id: ontwerp-serverroom-ups-noodstroom-capaciteit-berekenen
title: Serverruimte UPS en noodstroomcapaciteit berekenen
category: ontwerp
subcategory: Continuiteit
description: Stappenplan en rekenmethode om benodigd schijnbaar vermogen (VA), werkelijk vermogen (W) en overbruggingstijd voor een serverruimte-UPS te dimensioneren.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit]
tags: [ups, noodstroom, capaciteit, va, watt, power-factor, runtime, serverruimte, redundantie, n+1, pdu, shutdown]
wp: [P2-K1-W1, P2-K2-W1]
related: [capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, disaster-recovery-plan-bcp-sjabloon, ontwerp-dns-dhcp-redundantie-twee-locaties]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Uninterruptible Power Supply (UPS) beschermt servers, opslag en netwerkapparatuur tegen spanningsuitval, spanningsdippen en piekspanningen. Met een goede capaciteitsberekening voorkom je overbelasting tijdens een stroomstoring en garandeer je voldoende overbruggingstijd (runtime) voor een gecontroleerde shutdown of overname door een noodstroomaggregaat.

## UPS-topologie en kernbegrippen

Bij het kiezen van een UPS kijk je eerst naar de topologie en daarna naar het verschil tussen werkelijk vermogen in Watt (W) en schijnbaar vermogen in Volt-Ampere (VA). De verhouding hiertussen is de vermogensfactor (Power Factor, PF): `W = VA x PF`. Moderne servervoedingen hebben vaak een PF tussen 0,9 en 0,99, terwijl oudere of goedkopere UPS-modellen soms slechts PF 0,7 of 0,8 leveren.

| UPS-topologie | Omschakeltijd | Beschermingsniveau | Geschikt voor |
| --- | --- | --- | --- |
| Offline (Standby) | 5 tot 12 ms | Basis (alleen uitval en lichte pieken) | Losse werkplekken, kassa, klein kantoor |
| Line-Interactive | 2 tot 6 ms | Gemiddeld (inclusief AVR-spanningsregeling) | Netwerkkasten, kleine MKB-servers |
| Online (Double-Conversion) | 0 ms | Hoog (continu zuivere sinusspanning) | Serverruimtes, SAN, core-netwerk, kritieke IT |

## Rekenmethode voor belasting en runtime

Tel het verwachte verbruik van alle aangesloten apparaten op. Gebruik bij voorkeur gemeten piekwaarden of een realistisch percentage (bijvoorbeeld 70%) van het maximale voedingsvermogen als meetwaarden ontbreken. Reken vervolgens een groeimarge van 20 tot 30 procent mee en houd rekening met accuveroudering (na 3 tot 5 jaar daalt de accucapaciteit aanzienlijk).

Bij een N+1 of 2N redundant ontwerp met dubbele voedingen (A-feed en B-feed) mag elke UPS-groep onder normale omstandigheden maximaal 40 tot 45 procent belast worden. Zo blijft er na uitval van een UPS of stroompad nog ruimte over zonder dat de overgebleven UPS in bypass of overbelasting schiet.

```text safe
Rekenstappen UPS-dimensionering (ontwerpsjabloon)
1. Inventariseer apparatuur:
   P_totaal (W) = som van werkelijk verbruik per server, storage, switch en firewall
2. Voeg groeimarge toe (standaard 25%):
   P_ontwerp (W) = P_totaal x 1,25
3. Reken om naar schijnbaar vermogen (bijv. UPS met PF = 0,9):
   S_benodigd (VA) = P_ontwerp / PF
4. Bepaal benodigde runtime:
   T_runtime = T_detectie + T_shutdown_vms + T_shutdown_hosts + T_marge
5. Controleer redundantie (2N met A/B-PDU):
   Belasting per UPS tijdens normaal bedrijf maximaal 40% - 45% van capaciteit
   Belasting bij uitval van 1 UPS maximaal 80% - 90% van overgebleven UPS
```

## Voorbeeld

Een MKB-serverrack bevat twee virtualisatiehosts (elk 450 W gemeten piek), een NAS/SAN-unit (320 W), twee core-switches (samen 180 W) en een firewall met glasvezelmodem (60 W). De gewenste overbruggingstijd voor automatische shutdown is minimaal 15 minuten. De organisatie kiest voor twee Online Double-Conversion UPS-units in 2N-opstelling (A-feed en B-feed) met PF 0,9.

```text output
Inventarisatie belasting:
- 2x Virtualisatiehost : 2 x 450 W =  900 W
- 1x Storage (NAS/SAN) : 1 x 320 W =  320 W
- 2x Core-switch       : 2 x  90 W =  180 W
- 1x Firewall + modem  : 1 x  60 W =   60 W
Totale piekbelasting   : 1460 W

Dimensionering met 25% groeimarge:
- Ontwerpbelasting     : 1460 W x 1,25 = 1825 W
- Benodigd VA (PF 0,9) : 1825 W / 0,9  = 2028 VA

Keuze in 2N-opstelling (A-feed + B-feed):
- Per pad 1x 3000 VA / 2700 W Online UPS (+ externe accupack indien nodig)
- Normale belasting per UPS: 913 W / 2700 W = 34%
- Belasting bij uitval UPS-A: 1825 W / 2700 W = 68% (veilig onder 80%)
- Controle runtime-tabel fabrikant bij 1825 W: 18 minuten (doel 15 min gehaald)
- Shutdown-volgorde: min 3 melding, min 5 VMs uit, min 10 hosts + storage uit
```

## Veelvoorkomende fouten

- **Watt en VA door elkaar halen**: een UPS van 2000 VA met PF 0,7 levert maar 1400 W en raakt overbelast bij 1600 W belasting.
- **Beide voedingen op dezelfde UPS aansluiten**: bij een defect aan die ene UPS valt het hele rack alsnog uit, ondanks dubbele servervoedingen.
- **Geen automatische shutdown inrichten**: zonder netwerkmanagementkaart (SNMP) of shutdown-agent gaan servers hard uit zodra de accu leeg is, met kans op datacorruptie.
- **Vergeten dat switches en beheercomponenten stroom nodig hebben**: als de switch uitvalt, bereikt het shutdown-signaal de hosts niet meer.
- **Accuveroudering en omgevingstemperatuur negeren**: bij meer dan 25 graden Celsius in de serverruimte halveert de levensduur van loodzuuraccu's snel.

## Controle achteraf

- Controleer of de berekende belasting inclusief groeimarge onder 80 procent van de maximale Watt-capaciteit van de gekozen UPS blijft.
- Verifieer de exacte runtime bij de berekende belasting in de officiële runtime-grafiek van de fabrikant.
- Test periodiek (bijvoorbeeld halfjaarlijks) de accustatus, SNMP-alarmering en het gecontroleerde shutdown-script in een gepland onderhoudsvenster.
- Leg de A/B-stroomverdeling per rackunit en PDU-poort vast in de infrastructuurdocumentatie.
---
id: ontwerp-vlan-segmentatie-zorg-onderwijs-kantoor
title: VLAN-segmentatie ontwerpen voor zorg, onderwijs en kantoor
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen en sjabloon voor veilige VLAN-segmentatie met firewallzones en toegangsbeleid in zorg-, onderwijs- en kantooromgevingen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Security]
tags: [vlan, segmentatie, netwerkontwerp, firewall, zones, zorg, onderwijs, kantoor, gastnetwerk, iot, management-vlan, inter-vlan]
wp: [P2-K1-W1, P2-K2-W1, B1-K2-W1]
related: [vlan-subnetplan-vlsm, ontwerp-dns-dhcp-redundantie-twee-locaties, ontwerp-endpoint-security-lagen-edr-bitlocker-mfa, capaciteitsplanning]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerksegmentatie met Virtual LANs (VLANs) beperkt broadcast-verkeer en verkleint de schade bij een beveiligingsincident. Door apparaten op basis van vertrouwensniveau en functie in gescheiden VLANs te plaatsen en al het verkeer ertussen via een firewall te filteren, voorkom je dat een besmet werkstation of onbeveiligd IoT-apparaat direct bij kritieke servers kan komen.

## Segmentatieprincipes en sectorverschillen

Een veilig VLAN-ontwerp volgt het principe van *least privilege* en *default deny*: verkeer tussen twee VLANs is standaard geblokkeerd, tenzij er een gedocumenteerde firewallregel voor bestaat. Daarnaast hoort netwerkbeheer (switches, access points, out-of-band serverbeheer zoals iLO of iDRAC) altijd in een afgeschermd management-VLAN dat alleen vanaf een beheerwerkplek of jump host bereikbaar is.

| Sector | Kritieke VLANs | Belangrijkste isolatie-eis | Typisch risico zonder segmentatie |
| --- | --- | --- | --- |
| Kantoor | Management, Servers, Werkplekken, VoIP, Printers/IoT, Gast | Gast en IoT mogen alleen naar internet of specifieke printserver | Ransomware verspreidt zich van kantoor-pc naar back-upservers |
| Onderwijs | Management, Admin/Docenten, Studenten/BYOD, Examen, IoT/Digiborden, Gast | Studenten/BYOD volledig scheiden van administratie en examensystemen | Leerling op BYOD-laptop scant of verstoort cijferadministratie |
| Zorg | Management, EPD/Servers, Zorgwerkplekken, Medische IoT, Telefonie/Alarmering, Bezoekers | Medische apparatuur en verpleegoproep streng isoleren met strikte allowlist | Besmet bezoekers- of kantoorapparaat legt medische apparatuur stil |

## Ontwerpsjabloon voor VLAN-plan en firewallmatrix

Koppel elk VLAN bij voorkeur aan een herkenbaar subnet (bijvoorbeeld VLAN 20 op `10.10.20.0/24`) zodat beheerders en firewallregels direct leesbaar blijven. Vermijd VLAN 1 als productienetwerk en schakel ongebruikte switchpoorten uit of plaats ze in een dood parkeer-VLAN zonder routing.

```text safe
VLAN-ontwerpsjabloon (kopieer en vul in per locatie)
Locatiecode : LOC01
Routingpunt : Core-firewall (inter-VLAN inspectie actief)
Standaard   : Default Deny tussen alle zones

VLAN-ID | Naam          | Subnet          | Gateway      | Zone       | Doelgroep
--------|---------------|-----------------|--------------|------------|-------------------------
10      | MGMT          | 10.10.10.0/24   | 10.10.10.1   | Beheer     | Switches, APs, OOB, Jump
20      | SERVERS       | 10.10.20.0/24   | 10.10.20.1   | Datacenter | AD, DNS, applicaties
30      | USERS         | 10.10.30.0/23   | 10.10.30.1   | Intern     | Beheerde werkplekken
40      | VOIP          | 10.10.40.0/24   | 10.10.40.1   | Voice      | IP-telefoons (met QoS)
50      | IOT_PRINTERS  | 10.10.50.0/24   | 10.10.50.1   | Beperkt    | Printers, camera, badges
90      | GUEST_BYOD    | 10.10.90.0/23   | 10.10.90.1   | Untrusted  | Alleen internet (NAT)
999     | BLACKHOLE     | Geen subnet     | Geen         | Geen       | Ongebruikte switchpoorten
```

## Voorbeeld

Hieronder staat een uitgewerkte inter-VLAN toegangsmatrix voor een zorglocatie met gescheiden medische apparatuur (VLAN 60) en een bezoekersnetwerk (VLAN 90). Alleen strikt noodzakelijke poorten en doelen zijn toegestaan.

```text output
Inter-VLAN Firewallmatrix - Zorglocatie Noord
Regel | Bron-VLAN       | Doel-VLAN       | Dienst / Poort           | Actie | Toelichting
------|-----------------|-----------------|--------------------------|-------|-----------------------------
1     | VLAN 10 (MGMT)  | Alle VLANs      | SSH/22, HTTPS/443, SNMP  | ALLOW | Alleen vanaf Jump Host IP
2     | VLAN 30 (ZORG)  | VLAN 20 (SRV)   | DNS/53, LDAPS/636, 443   | ALLOW | Toegang tot AD en EPD-web
3     | VLAN 60 (MED)   | VLAN 20 (SRV)   | HL7/2575 (1 server-IP)   | ALLOW | Koppeling met EPD-server
4     | VLAN 60 (MED)   | Internet        | Alles                    | DENY  | Geen direct internetverkeer
5     | VLAN 90 (GAST)  | Internet        | HTTP/80, HTTPS/443, DNS  | ALLOW | Client isolation op Wi-Fi
6     | VLAN 90 (GAST)  | RFC1918 intern  | Alles                    | DENY  | Geen toegang tot intern LAN
7     | Alle VLANs      | Alle VLANs      | Alles (overig)           | DENY  | Logging actief voor audits
```

## Veelvoorkomende fouten

- **Inter-VLAN routing op een Layer 3-switch zonder ACLs of firewall**: hiermee zijn alle VLANs alsnog volledig bereikbaar voor elkaar en vervalt het beveiligingsvoordeel.
- **VLAN 1 blijven gebruiken voor beheer of gebruikers**: veel apparaten gebruiken VLAN 1 standaard als native VLAN, wat risico geeft op configuratiefouten en VLAN-hopping.
- **Geen client isolation op het gast- of BYOD-Wi-Fi**: gasten of studenten kunnen elkaar dan rechtstreeks aanvallen binnen hetzelfde subnet.
- **Te ruime firewallregels zoals `ANY -> SERVERS`**: een enkele brede regel maakt segmentatie in de praktijk waardeloos.
- **Printers, camera's en gebouwbeheer in het gebruikers-VLAN plaatsen**: IoT-apparaten ontvangen zelden beveiligingsupdates en vormen een zwakke schakel.

## Controle achteraf

- Controleer met een testapparaat in het gast- en IoT-VLAN dat pingen of verbinden naar RFC1918-adressen in het server- en management-VLAN wordt geblokkeerd.
- Verifieer dat op alle trunk-poorten alleen toegestane VLAN-IDs worden doorgelaten (geen `allow all`) en dat het native VLAN expliciet is ingesteld.
- Controleer of de firewall expliciete logging heeft op de laatste `DENY ALL`-regel om geblokkeerde pogingen en vergeten legitieme stromen zichtbaar te maken.
- Zorg dat DHCP-scopes, DNS-zones en switchpoortbeschrijvingen overeenkomen met het VLAN-plan.
---
id: ontwerp-dns-dhcp-redundantie-twee-locaties
title: DNS- en DHCP-redundantie ontwerpen over twee locaties
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurontwerp voor hoogbeschikbare DNS- en DHCP-dienstverlening over twee fysieke vestigingen met failover, split-scope en lokale overleving.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Continuiteit]
tags: [dns, dhcp, redundantie, failover, split-scope, multisite, wan-uitval, lease-time, forwarder, active-directory, hoogbeschikbaarheid, ipam]
wp: [P2-K1-W1, P2-K2-W1]
related: [high-availability-beschikbaarheid-sla-rekenen, vlan-subnetplan-vlsm, ontwerp-vlan-segmentatie-zorg-onderwijs-kantoor, disaster-recovery-plan-bcp-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder DNS en DHCP kunnen werkplekken geen IP-adres verkrijgen en geen servers of clouddiensten vinden. In een omgeving met twee vestigingen moet het ontwerp niet alleen het uitvallen van een enkele server opvangen, maar ook garanderen dat elke locatie zelfstandig blijft doorwerken als de WAN-verbinding (VPN of MPLS) tussen beide vestigingen wegvalt.

## Redundantiemodellen voor DNS en DHCP

Voor interne DNS is het standaardontwerp om op elke locatie minimaal een eigen DNS-server te plaatsen (bijvoorbeeld twee Active Directory-geïntegreerde domeincontrollers of een primaire en secundaire DNS-server via zone transfers). Werkplekken krijgen via DHCP altijd eerst hun lokale DNS-server en als tweede de DNS-server op de andere locatie.

Voor DHCP bestaan drie gangbare redundantiemodellen:

| Model | Werking | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| DHCP Failover (Hot Standby) | Primaire server op locatie bedient clients; partner op andere locatie neemt pas over bij uitval | Lokale leases blijven lokaal; gedeelde leasedatabase | Vereist goede tijdsynchronisatie (NTP) en MCLT-instelling |
| DHCP Failover (Load Balance) | Beide servers delen actief IP-adressen uit (bijv. 50/50) binnen dezelfde scope | Lastverdeling en snelle overname | Extra WAN-verkeer als partner op andere locatie staat |
| Split-Scope (80/20) | Scope wordt opgesplitst in twee losse bereiken zonder synchronisatie | Eenvoudig, werkt merk- en platformonafhankelijk | Geen gedeelde leasedatabase; 20% bereik kan bij lange storing vollopen |

## Ontwerpsjabloon voor twee locaties

Bij twee locaties met elk een eigen VLAN-indeling werkt **DHCP Failover in Hot Standby** meestal het schoonst: Locatie A is primair voor de scopes van A en standby voor B; Locatie B is primair voor de scopes van B en standby voor A. Configureer op de routers of Layer 3-switches per VLAN altijd twee DHCP-relays (`ip helper-address`), gericht op beide DHCP-servers.

```text safe
Multisite DNS/DHCP-ontwerpsjabloon (Hoofdkantoor A + Nevenvestiging B)
- Servers:
  DC-DNS-DHCP-01 (Locatie A): 10.10.20.11  | Primair voor A, Standby voor B
  DC-DNS-DHCP-02 (Locatie B): 10.20.20.11  | Primair voor B, Standby voor A
- DNS-ontwerp:
  Interne zones   : AD-integrated of Primary/Secondary met AXFR/IXFR replicatie
  Externe lookups : Lokale forwarders naar 2 onafhankelijke resolvers per locatie
  Client-volgorde : Locatie A -> [10.10.20.11, 10.20.20.11]
                    Locatie B -> [10.20.20.11, 10.10.20.11]
- DHCP-ontwerp (Hot Standby):
  Lease-duur      : 8 dagen (vaste werkplekken), 4 uur (Wi-Fi/gasten)
  MCLT            : 1 uur (Maximum Client Lead Time)
  State Switchover: 60 minuten (automatische overgang naar Partner Down)
  Relay per VLAN  : ip helper-address 10.10.20.11 en 10.20.20.11
```

## Voorbeeld

Hieronder zie je hoe het ontwerp reageert tijdens twee realistische storingen in een organisatie met Hoofdkantoor A (`10.10.0.0/16`) en Nevenvestiging B (`10.20.0.0/16`).

```text output
Scenario 1: Server DC-DNS-DHCP-02 (Locatie B) valt uit, WAN is actief
- DNS Locatie B  : Clients schakelen na time-out (1-2 sec) over op 10.10.20.11 (Locatie A).
- DHCP Locatie B : Router stuurt DHCP-requests via tweede ip helper-address naar 10.10.20.11.
                   Hot Standby op Locatie A deelt adressen uit voor scopes van Locatie B.
- Gevolg         : Gebruikers op Locatie B merken vrijwel geen onderbreking.

Scenario 2: WAN-link tussen Locatie A en B valt uit, beide servers draaien
- DNS Locatie B  : Lokale server 10.20.20.11 lost interne zones en internetnamen direct op
                   via de lokale internetbreakout van Locatie B.
- DHCP Locatie B : Lokale server 10.20.20.11 gaat naar status "Communications Interrupted"
                   en blijft volledig nieuwe leases uitdelen voor alle scopes van Locatie B.
- Gevolg         : Lokale systemen en clouddiensten op Locatie B blijven doorwerken.
```

## Veelvoorkomende fouten

- **Alle DNS-forwarders via het hoofdkantoor laten lopen**: als de WAN-link wegvalt, werkt zelfs internet en SaaS op de nevenvestiging niet meer ondanks een eigen internetlijn.
- **Slechts een `ip helper-address` op de router configureren**: de tweede DHCP-server staat dan klaar, maar ontvangt nooit DHCP-aanvragen zodra de primaire server uitvalt.
- **Tijdsverschil tussen DHCP-failoverservers**: bij een klokverschil groter dan 60 seconden weigert DHCP-failover de synchronisatie; NTP-configuratie is daarom verplicht.
- **Statische reserveringen of DNS-records vergeten te repliceren**: controleer dat DHCP-failoverrelaties wijzigingen synchroniseren (bij Windows DHCP gebeurt dit niet altijd automatisch bij nieuwe reserveringen zonder replicate-actie).
- **Te korte DHCP-lease op kantoornetwerken**: een lease van 15 minuten veroorzaakt onnodige belasting en snelle uitval als DHCP kort onbereikbaar is.

## Controle achteraf

- Controleer op een werkplek in elke locatie met `ipconfig /all` (of `nmcli`) dat de lokale DNS-server als eerste staat en de externe DNS-server als tweede.
- Simuleer in een onderhoudsvenster een uitval van de lokale DHCP/DNS-service en verifieer dat een testclient een lease en DNS-antwoord krijgt vanaf de andere locatie.
- Verifieer de DHCP-failoverstatus (`Normal`) en controleer of de scopes voldoende vrije IP-adressen bevatten (minimaal 20 procent vrij).
- Controleer op de firewall dat het benodigde replicatieverkeer (zoals TCP 647 voor Windows DHCP Failover en DNS TCP/UDP 53) tussen beide servers is toegestaan en gelogd.
---
id: ontwerp-endpoint-security-lagen-edr-bitlocker-mfa
title: Endpoint security ontwerpen in lagen met EDR, BitLocker en MFA
category: ontwerp
subcategory: Infrastructuurontwerp
description: Gelaagd beveiligingsontwerp (defense in depth) voor werkstations en laptops met schijfversleuteling, EDR, MFA, least privilege en patchbeheer.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security]
tags: [endpoint-security, defense-in-depth, edr, bitlocker, mfa, tpm, least-privilege, hardening, patchbeheer, zero-trust, werkplekbeveiliging, ransomware]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-vlan-segmentatie-zorg-onderwijs-kantoor, ontwerp-back-up-3-2-1-1-0-regel-toepassen, disaster-recovery-plan-bcp-sjabloon, backup-herstelprocedure]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Werkplekken en laptops zijn het meest aangevallen onderdeel van een IT-omgeving. Een enkele maatregel, zoals alleen een virusscanner, is onvoldoende tegen moderne phishing, diefstal of ransomware. Met een gelaagd ontwerp (*defense in depth*) vangt de volgende beveiligingslaag een aanval op als een eerdere laag wordt omzeild.

## Defense in depth op de eindgebruikerswerkplek

Een compleet endpoint-beveiligingsontwerp combineert preventieve maatregelen (aanval voorkomen), detectieve maatregelen (afwijkend gedrag zien) en herstelmaatregelen (schade beperken). Elk onderdeel dekt een specifiek dreigingsscenario af.

| Beveiligingslaag | Concrete maatregel | Primaire dreiging die wordt beperkt |
| --- | --- | --- |
| Identiteit | Phishing-resistente MFA (FIDO2, Windows Hello, Authenticator) | Gestolen wachtwoorden, credential stuffing |
| Fysiek en opslag | Volledige schijfversleuteling (BitLocker/FileVault) met TPM 2.0 | Diefstal of verlies van laptop, offline uitlezen |
| Rechtenbeheer | Standaardgebruiker (geen lokale admin) + LAPS voor beheer | Uitvoeren van malware met systeemrechten |
| OS en applicaties | Automatisch patchbeheer, OS-hardening, applicatie-allowlisting | Misbruik van bekende kwetsbaarheden (CVEs) |
| Detectie en respons | EDR (Endpoint Detection and Response) met centrale monitoring | Bestandsloze malware, lateral movement, ransomware |
| Netwerk op host | Host-firewall actief met blokkade voor onderling werkplekverkeer | Verspreiding tussen werkstations binnen hetzelfde VLAN |

## Ontwerpsjabloon voor werkplekbeleid

Leg de minimale beveiligingseisen vast in een baseline voordat apparaten worden uitgerold via MDM (zoals Intune) of Group Policy. Koppel compliance-regels aan voorwaardelijke toegang (Conditional Access), zodat een onversleutelde of niet-gepatchte laptop geen toegang krijgt tot bedrijfsdata.

```text safe
Endpoint Security Baseline (ontwerpsjabloon MBO-4 / MKB)
1. Identiteit & Toegang:
   - MFA verplicht voor alle gebruikers en verplicht phishing-resistent voor admins
   - Standaardaccount zonder lokale administratorrechten
   - Uniek lokaal beheerderswachtwoord per apparaat via LAPS
2. Schijfversleuteling:
   - BitLocker (XTS-AES 256) verplicht op OS- en dataschijven via TPM 2.0
   - Herstelsleutel automatisch geback-upt in centraal MDM/AD (nooit op papier bij laptop)
   - BIOS/UEFI beveiligd met wachtwoord en Secure Boot ingeschakeld
3. Patching & Hardening:
   - Kritieke OS- en browserupdates binnen 7 dagen; reguliere updates binnen 14 dagen
   - Macro's uit internetbestanden standaard geblokkeerd; USB-opslag beperkt op risicowerkplekken
4. EDR & Host-firewall:
   - EDR-agent met tamper protection actief op 100% van werkplekken en servers
   - Automatische netwerkisolatie bij High/Critical ransomware-detectie
   - Host-firewall blokkeert inkomend SMB (445) en RDP (3389) tussen werkstations
```

## Voorbeeld

Hieronder zie je hoe de lagen samenwerken bij twee veelvoorkomende incidenten in een organisatie.

```text output
Incident A: Laptop van medewerker wordt gestolen uit de trein
- Laag 1 (TPM + BitLocker): Schijf is versleuteld; uitbouwen van SSD levert onleesbare data op.
- Laag 2 (BIOS/Secure Boot): Opstarten vanaf USB om wachtwoorden te omzeilen is geblokkeerd.
- Laag 3 (MDM + MFA): Beheerder trekt sessietokens in en stuurt remote wipe bij online komen.
- Resultaat: Geen datalek; meldingsplicht kan goed onderbouwd worden beoordeeld.

Incident B: Medewerker opent malafide bijlage uit phishingmail
- Laag 1 (Macro-blokkade): Kwaadaardige Office-macro wordt direct geblokkeerd.
- Laag 2 (Geen lokale admin): Eventueel script kan geen systeemdiensten uitschakelen.
- Laag 3 (EDR + Tamper Protection): EDR herkent verdacht PowerShell-gedrag, stopt het proces
  en isoleert het werkstation automatisch van het netwerk voordat bestanden versleuteld worden.
- Laag 4 (Host-firewall): Geen zijwaartse verspreiding via SMB naar buur-werkplekken.
```

## Veelvoorkomende fouten

- **Gebruikers toch lokale adminrechten geven voor gemak**: een enkel klikmoment op een fout bestand geeft een aanvaller dan direct volledige controle over het systeem.
- **BitLocker inschakelen zonder centrale opslag van herstelsleutels**: na een BIOS-update kan een gebruiker buitengesloten raken en gaat lokale data verloren.
- **EDR installeren zonder opvolging op meldingen**: zonder duidelijke alarmering (SOC of beheerteam) blijven waarschuwingen dagenlang ongelezen.
- **Tamper protection vergeten**: zonder manipulatiebeveiliging schakelen aanvallers eerst de EDR- of antivirusagent uit voordat ze ransomware starten.
- **Uitzonderingen voor directie of beheerders op MFA**: juist accounts met hoge rechten of toegang tot gevoelige gegevens zijn het primaire doelwit.

## Controle achteraf

- Controleer in het MDM- of beheerdashboard of minimaal 98 tot 100 procent van de actieve endpoints voldoet aan de eisen voor BitLocker, EDR en patchniveau.
- Verifieer steekproefsgewijs of BitLocker-herstelsleutels daadwerkelijk zijn opgeslagen bij de juiste computerobjecten.
- Test met een standaardgebruikersaccount of het installeren van willekeurige software of uitschakelen van de EDR-service wordt geblokkeerd.
- Controleer maandelijks de lijst met beheerdersaccounts en uitzonderingsgroepen op overbodige rechten.
---
id: ontwerp-back-up-3-2-1-1-0-regel-toepassen
title: Back-uparchitectuur ontwerpen volgens de 3-2-1-1-0-regel
category: ontwerp
subcategory: Continuiteit
description: Praktisch ontwerpmodel om de 3-2-1-1-0-back-upregel met immutable opslag, RPO/RTO-doelen en geautomatiseerde hersteltests in te richten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Security]
tags: [backup, 3-2-1-1-0, immutable, air-gap, rpo, rto, hersteltest, ransomware, offsite, retentie, continuiteit, disaster-recovery]
wp: [P2-K1-W1, P2-K2-W1, B1-K2-W1]
related: [backup-herstelprocedure, disaster-recovery-plan-bcp-sjabloon, high-availability-beschikbaarheid-sla-rekenen, ontwerp-endpoint-security-lagen-edr-bitlocker-mfa]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een back-up is het laatste vangnet bij hardwarestoringen, menselijke fouten, brand of een ransomware-aanval. De klassieke 3-2-1-regel is uitgebreid naar **3-2-1-1-0** omdat moderne aanvallers actief op zoek gaan naar online back-ups om deze eerst te wissen of te versleutelen. Met dit ontwerpmodel richt je een aantoonbaar herstelbare back-uparchitectuur in.

## De vijf pijlers van de 3-2-1-1-0-regel

Elk cijfer in de regel dekt een ander risico af. Daarnaast moet de back-upinfrastructuur altijd losstaan van het primaire Active Directory-domein: als domeinbeheerdersaccounts worden buitgemaakt, mag de aanvaller daarmee niet kunnen inloggen op de back-upserver of opslag.

| Cijfer | Betekenis | Beschermt tegen | Praktische invulling |
| --- | --- | --- | --- |
| 3 | Minimaal 3 kopieën van de data (1x productie + 2x back-up) | Enkelvoudig gegevensverlies of corruptie | Productie-SAN + lokale back-up + externe kopie |
| 2 | Opgeslagen op minimaal 2 verschillende typen media | Mediaspecifiek defect of firmwarefout | Lokale Linux-repository (disk) + S3 Object Storage of tape |
| 1 | Minimaal 1 kopie op een externe locatie (offsite) | Brand, waterschade, inbraak in serverruimte | Cloud object storage in EU-regio of tweede datacenter |
| 1 | Minimaal 1 kopie offline, air-gapped of immutable | Ransomware en kwaadwillende verwijdering | S3 Object Lock (Compliance mode) of geharde Linux XFS-repo |
| 0 | 0 fouten na geautomatiseerde herstelverificatie | Stille back-upcorruptie en onbruikbare herstelpunten | Automatische boot-test in geïsoleerde sandbox + kwartaaltest |

## RPO, RTO en retentiesjabloon

Stem de back-upfrequentie en opslagkeuze af op de bedrijfsdoelen: **RPO** (Recovery Point Objective: maximaal toelaatbaar dataverlies in tijd) en **RTO** (Recovery Time Objective: maximale toegestane hersteltijd). Gebruik voor langere bewaartermijnen het GFS-schema (Grandfather-Father-Son: dagelijks, wekelijks, maandelijks).

```text safe
Back-up ontwerpsjabloon (3-2-1-1-0 + capaciteit)
1. Eisen per systeemgroep:
   - Kritieke systemen (ERP/AD/DB) : RPO <= 4 uur  | RTO <= 8 uur
   - Standaard servers (Files/Web) : RPO <= 24 uur | RTO <= 24 uur
2. Beveiliging back-upomgeving:
   - Back-upserver NIET lid van productie-Active Directory
   - Eigen beheeraccounts met phishing-resistente MFA
   - Immutable periode minimaal 30 dagen (langer dan gemiddelde detectietijd ransomware)
3. Vuistregel opslagberekening (voorbeeld met 5% dagelijkse wijziging):
   Benodigd = (Volle_backup x Compressie) x Aantal_GFS_punten + (Increments x Dagen) + 25% marge
4. Hersteltestplan:
   - Wekelijks : geautomatiseerde opstart- en checksumtest van kritieke VMs
   - Per kwartaal : handmatige restore-oefening inclusief meting van werkelijke RTO
```

## Voorbeeld

Een organisatie heeft 4 TB aan productiedata (na 50% compressie en deduplicatie is een volledige back-up 2 TB) met gemiddeld 5 procent dagelijkse wijziging (0,1 TB per dag na compressie). De eis is RPO 4 uur voor kritieke VMs, RTO 8 uur en 30 dagen onveranderbare opslag.

```text output
Architectuur 3-2-1-1-0 voor 4 TB productieomgeving:
- Kopie 1 (Productie) : Virtualisatiecluster op lokale NVMe/SAN-opslag (4 TB)
- Kopie 2 (Lokaal)    : Geharde Linux-server met XFS immutable repository (14 dagen lokaal)
                        Elke 4 uur incrementele snapshot (RPO = 4 uur), snel lokaal herstel
- Kopie 3 (Offsite)   : Cloud S3 Object Storage (EU-datacenter) met Object Lock (30 dagen)
                        Retentie: 14 dagelijks, 4 wekelijks, 6 maandelijks (GFS)

Globale opslaginschatting lokaal (14 dagen):
- 1x Volledige back-up (gecomprimeerd) : 2,0 TB
- 13x Dagelijkse wijziging (0,1 TB)    : 1,3 TB
- Groei- en werkruimte (+30%)          : 1,0 TB
- Totaal lokaal benodigd               : ca. 4,5 TB (advies: 8 TB bruikbare RAID-opslag)

Verificatie (de 0 in 3-2-1-1-0):
- Elke zondag automatische sandbox-restore van DC en ERP-server -> 0 fouten gerapporteerd
- Kwartaaltest volledige VM-restore gemeten op 2 uur en 15 min (binnen RTO van 8 uur)
```

## Veelvoorkomende fouten

- **RAID of synchronisatie (zoals OneDrive/DFS) aanzien voor een back-up**: een verwijderd of versleuteld bestand wordt direct mee-gerepliceerd naar alle schijven of clients.
- **Back-upserver koppelen aan het productie-AD**: zodra een aanvaller Domain Admin wordt, kan deze inloggen op de back-upconsole en alle herstelpunten verwijderen.
- **Immutable retentie korter instellen dan de gemiddelde verblijftijd van aanvallers**: met slechts 3 dagen lock kunnen eerdere schone back-ups alsnog overschreven worden.
- **Nooit een echte hersteltest uitvoeren**: een groen vinkje bij een back-uptaak bewijst alleen dat data is weggeschreven, niet dat een server of database daadwerkelijk opstart.
- **SaaS-data zoals Microsoft 365 vergeten**: cloudproviders zorgen voor platformbeschikbaarheid, niet voor langdurige bescherming tegen onbedoeld verwijderen of ransomware op gebruikersdata.

## Controle achteraf

- Controleer of alle vijf onderdelen van 3-2-1-1-0 aantoonbaar zijn ingericht en gedocumenteerd per kritieke applicatie.
- Verifieer dat de beheerder van de back-upconsole een immutable herstelpunt niet voortijdig kan verwijderen of de lock-periode kan verkorten.
- Controleer de uitkomst en hersteltijd van de meest recente restore-test en vergelijk die met de afgesproken RPO en RTO.
- Verifieer dat meldingen bij mislukte back-uptaken direct uitkomen bij een bewaakt ticketsysteem of mailbox buiten het getroffen systeem.
