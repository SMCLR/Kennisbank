---
id: ontwerp-applicatie-otap-data-scheiding-rechten
title: OTAP-ontwerp met datascheiding en rechtenmatrix
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijn voor strikte netwerk-, data- en rechtenscheiding tussen Ontwikkel-, Test-, Acceptatie- en Productieomgevingen.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Ontwerp, OTAP, RBAC]
tags: [otap, dtap, omgevingscheiding, rbac, functiescheiding, testdata, anonimisering, avg, gdpr, deployment, rechtenmatrix, toegangscontrole]
wp: [P2-K1-W1, B1-K2-W1, B1-K2-W2]
related: [otap-straat-ontwikkel-test-acceptatie-productie, patchmanagement-procedure, ontwerp-endpoint-patch-ring-compliance-doelen, ontwerp-disaster-recovery-failback-terugkeerplan]
status: general
errorcodes: []
source: Algemene IT-architectuur- en beheerrichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een applicatielandschap met een OTAP-straat (Ontwikkel, Test, Acceptatie, Productie) voorkomt dat ongeteste wijzigingen of foutieve configuraties direct de bedrijfsvoering raken. In een goed ontwerp zijn deze vier lagen niet alleen gescheiden qua servers, maar ook op netwerk-, identiteits-, secret- en dataniveau. Zo blijft productiedata beschermd tegen onbevoegde inzage en blijft functiescheiding tussen ontwikkelaars en beheerders afdwingbaar.

## Ontwerpprincipes en scheidingslagen

Elke OTAP-laag krijgt een eigen beveiligingszone, eigen serviceaccounts en eigen database-instanties of strikt gescheiden databases met eigen credentials. Persoonsgegevens uit Productie (P) mogen nooit ruw worden gekopieerd naar Ontwikkel (O) of Test (T) vanwege de AVG; gebruik daarvoor synthetische of geanonimiseerde datasets. Voor Acceptatie (A) geldt dat de infrastructuur en versie gelijk zijn aan Productie, zodat migraties en performance realistisch worden getest.

| Laag | Netwerkzone | Dataset | Toegang ontwikkelaar | Deployment-methode |
| :--- | :--- | :--- | :--- | :--- |
| Ontwikkel (O) | VLAN-DEV | Synthetisch | Schrijven + debug | Handmatig of CI-build |
| Test (T) | VLAN-TST | Geanonimiseerd | Alleen lezen logs | Geautomatiseerde CI/CD |
| Acceptatie (A) | VLAN-ACC | Gepseudonimiseerd | Geen directe login | Goedgekeurde release-pipeline |
| Productie (P) | VLAN-PRD | Live productiedata | Geen toegang | Change-ticket + vier-ogenprincipe |

## Ontwerpsjabloon OTAP-scheiding

```text safe
OTAP-ARCHITECTUURSJABLOON (APPLICATIE: KLANTPORTAAL)
====================================================
1. Netwerk- en naamgevingsscheiding
   - O: 10.40.10.0/24  (VLAN 410) | dev-app01 / dev-db01
   - T: 10.40.20.0/24  (VLAN 420) | tst-app01 / tst-db01
   - A: 10.40.30.0/24  (VLAN 430) | acc-app01 / acc-db01
   - P: 10.40.40.0/24  (VLAN 440) | prd-app01 / prd-db01
   - Firewall: verkeer tussen O/T/A en P standaard DENY (geen directe SQL/API-koppeling).

2. Identiteiten, secrets en rechten (RBAC + functiescheiding)
   - Groep GG-APP-DEV : Beheer op O, Read-Only logging op T, Geen rechten op A/P.
   - Groep GG-APP-TST : Functioneel testen op T/A, Geen beheerrechten op OS/DB.
   - Groep GG-APP-OPS : Beheer en uitrol op A/P via JIT/PAM-account met MFA.
   - Secrets          : Per laag een eigen Vault/KeyVault; rotatie elke 90 dagen.

3. Databeleid en promotiepad
   - Promotie code    : O -> T -> A -> P (nooit hotfix direct in P zonder terugkoppeling).
   - Dataverversing   : P -> masker-pipeline -> T/A (BSN, e-mail, IBAN vervangen).
```

## Voorbeeld

Bij een audit op een nieuw facturatieportaal wordt de firewall- en rechtenconfiguratie per OTAP-laag doorgelicht voordat livegang wordt goedgekeurd.

```text output
[AUDIT OTAP-SCHEIDING - FACTURATIEPORTAAL]
Netwerkscheiding : PASS (VLAN 410/420/430/440 geïsoleerd; ACL blokkeert T->P)
Serviceaccounts  : PASS (svc_fact_dev/tst/acc/prd hebben unieke wachtwoorden in Vault)
Rechtenmatrix    : PASS (GG-APP-DEV heeft 0 rechten op acc-db01 en prd-db01)
Datamaskering    : PASS (laatste refresh A bevat 0 herleidbare klant-IBAN's)
Audit-oordeel    : GOEDGEKEURD VOOR PRODUCTIE-RELEASE
```

## Veelvoorkomende fouten

- **Productiedata rechtstreeks naar Test kopiëren**: een ongemaskeerde database-restore in Test lekt persoonsgegevens naar omgevingen met lagere beveiliging en ruimere toegangsrechten.
- **Gedeelde serviceaccounts of secrets over meerdere lagen**: een gelekt wachtwoord uit Ontwikkel geeft dan direct toegang tot de Productiedatabase.
- **Ontwikkelaars permanente beheerrechten op Productie geven**: hiermee vervalt functiescheiding en kunnen ongeteste wijzigingen buiten change management om worden doorgevoerd.
- **Acceptatieomgeving verwaarlozen**: als A een andere OS-versie, firewallregel of certificaatketen heeft dan P, worden uitrolfouten pas in productie zichtbaar.

## Controle achteraf

1. Verifieer met een netwerktest dat verbindingen vanaf O, T en A naar Productie-databases en managementpoorten worden geblokkeerd.
2. Controleer in de directory en database dat geen enkel ontwikkelaarsaccount lid is van productiegroepen en dat serviceaccounts uniek zijn per omgeving.
3. Steekproef op test- en acceptatiedata: bevestig dat gevoelige velden (zoals naam, e-mail, telefoonnummer en rekeningnummer) aantoonbaar zijn gemaskeerd.
4. Test één volledige releasestap via de pipeline van O naar A en controleer of goedkeuring volgens het vier-ogenprincipe wordt afgedwongen.

---
id: ontwerp-wifi-high-density-conferentie-leslokaal
title: High-density Wi-Fi ontwerpen voor leslokalen en conferentiezalen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpaanpak voor draadloze netwerken met veel gelijktijdige gebruikers door te dimensioneren op airtime, celgrootte en kanaalbreedte.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Ontwerp, Wi-Fi, Netwerken]
tags: [wifi, wlan, high-density, airtime, kanaalplanning, 5ghz, 6ghz, leslokaal, conferentiezaal, access-point, roaming, rrm]
wp: [P2-K1-W1, B1-K2-W1]
related: [capaciteitsplanning, qos-concept, ontwerp-voip-qos-vlan-poe-eisen]
status: general
errorcodes: []
source: Algemene IT-architectuur- en beheerrichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In volle leslokalen, examenruimtes en conferentiezalen is niet de dekking (signaalsterkte), maar de beschikbare zendtijd (*airtime*) de beperkende factor. Een high-density Wi-Fi-ontwerp voorkomt dat clients elkaar verdringen op hetzelfde kanaal, door kleinere cellen, smalle kanaalbreedtes en realistische limieten per radio te plannen.

## Ontwerprichtlijnen voor hoge gebruikersdichtheid

Wi-Fi werkt half-duplex op een gedeeld medium: op één kanaal kan steeds maar één apparaat tegelijk zenden (zonder volledig gelijktijdige OFDMA-scheduling over alle legacy clients). In high-density ruimtes kies je daarom voor meer access points met een lager zendvermogen in plaats van enkele access points op maximaal vermogen. Gebruik bij voorkeur de 5 GHz- en 6 GHz-band, zet 2,4 GHz uit op een deel van de access points om co-channel interferentie te voorkomen en houd kanaalbreedtes smal (20 MHz op 5 GHz).

| Ontwerpparameter | Kantoor (standaard) | Leslokaal / Conferentiezaal (high-density) | Reden in ontwerp |
| :--- | :--- | :--- | :--- |
| Actieve clients per radio | 25 tot 35 | 25 tot 40 (harde grens ~50) | Houdt airtime-benutting onder 60% |
| Kanaalbreedte 5 GHz | 40 MHz | 20 MHz | Meer niet-overlappende kanalen beschikbaar |
| Minimale datarate (5 GHz) | 6 of 12 Mbps | 12 of 24 Mbps | Beperkt trage managementframes en sticky clients |
| Zendvermogen (Tx Power) | Gemiddeld | Laag tot gemiddeld (8-14 dBm) | Creëert kleine cellen met minder interferentie |
| Aantal SSID's per radio | Maximaal 4 | Maximaal 2 tot 3 | Voorkomt onnodige beacon-overhead |

## Rekenvoorbeeld capaciteit en AP-aantal

```text safe
REKENVOORBEELD HIGH-DENSITY CONFERENTIEZAAL
===========================================
Uitgangspunten:
- Zitplaatsen               : 180 bezoekers
- Gemiddeld aantal devices  : 1,5 per persoon (laptop + smartphone) = 270 devices
- Gelijktijdigheidsfactor   : 75% actief -> 203 actieve clients
- Ontwerplimiet per 5 GHz   : 35 actieve clients per radio (veilige marge)
- Verkeersprofiel           : 2 Mbps gemiddeld per actieve client (presentatie/web/video)

Berekening benodigde radio's (5 GHz):
- Minimaal aantal AP's      = ceil(203 / 35) = 6 access points (single-5 GHz radio)
- Met N+1 redundantie       = 7 access points (of 4 dual-5 GHz / tri-band AP's)
- Benodigde uplink totaal   = 203 * 2 Mbps = 406 Mbps piek -> 1 Gbps PoE+ per AP volstaat
  (advies: 2,5 Gbps mGig bij Wi-Fi 6E/7 en veel lokale video/bestandsverkeer)

Kanaal- en RF-plan (5 GHz, 20 MHz):
- Gebruik niet-overlappende kanalen: 36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 108, 112
- Schakel 2,4 GHz uit op minimaal de helft van de AP's (alleen kanalen 1, 6, 11 gebruiken)
- Beperk broadcast/multicast naar draadloze clients (mDNS/ARP-filtering op controller)
```

## Voorbeeld

Na een voorspellende site survey in een schoolgebouw met een aula van 180 plaatsen wordt de uitkomst van het RF-ontwerp samengevat voor goedkeuring.

```text output
[WIFI HIGH-DENSITY VALIDATIE - AULA A01]
Doelspecificatie : 203 actieve clients | -65 dBm primair | -70 dBm secundair
Geplaatste AP's  : 7x Wi-Fi 6E plafondsysteem (directioneel bij plafondhoogte 7m)
Kanaalplan 5 GHz : 20 MHz (kanalen 36, 44, 52, 60, 100, 108, 116 - 0 overlap)
Airtime-simulatie: 48% gemiddeld bij piekbelasting (doel: onder 60%)
Uplink & PoE     : 7x 2,5GbE PoE+ (klasse 4, 25,5 W per poort; budget 178,5 W)
Status ontwerp   : GEREED VOOR UITVOERING EN POST-INSTALL SURVEY
```

## Veelvoorkomende fouten

- **Dimensioneren op vierkante meters in plaats van gebruikers**: één access point geeft prima signaal in een zaal van 200 m2, maar zakt volledig in zodra 120 leerlingen tegelijk inloggen.
- **80 MHz kanalen aanzetten in een dichte ruimte**: brede kanalen verlagen het aantal beschikbare kanalen drastisch en veroorzaken zware co-channel interferentie tussen naburige access points.
- **Te veel SSID's uitzenden**: elke extra SSID voegt periodieke beacon-frames toe; bij 6 SSID's en lage basisrates gaat een groot deel van de airtime verloren aan overhead.
- **Access points te hoog monteren met omnidirectionele antennes**: bij plafonds hoger dan 5 meter verstrooit een omni-antenne het signaal te breed; gebruik dan directionele antennes of lagere montage.

## Controle achteraf

1. Voer na montage een *post-installation validation survey* uit en controleer of het primaire signaal overal minimaal `-65 dBm` en de SNR minimaal `25 dB` is.
2. Controleer op de Wi-Fi-controller dat het zendvermogen en de kanaaltoewijzing geen aangrenzende AP's op hetzelfde 20 MHz-kanaal plaatsen.
3. Meet tijdens een volle les of bijeenkomst de kanaalbezetting (*channel utilization*) en verifieer dat deze onder de 60% blijft.
4. Test roaming door al lopend een spraak- of videogesprek te voeren tussen twee aangrenzende access points zonder merkbare uitval.

---
id: ontwerp-voip-qos-vlan-poe-eisen
title: VoIP-netwerkontwerp met QoS, Voice VLAN en PoE-budget
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpeisen voor betrouwbare IP-telefonie op het bedrijfsnetwerk met gescheiden Voice VLAN, DSCP-prioritering en PoE-dimensionering.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Ontwerp, VoIP, QoS, PoE]
tags: [voip, qos, dscp, vlan, voice-vlan, poe, poe-plus, lldp-med, jitter, latency, sip, rtp]
wp: [P2-K1-W1, B1-K2-W1, P2-K2-W1]
related: [qos-concept, capaciteitsplanning, ontwerp-wifi-high-density-conferentie-leslokaal]
status: general
errorcodes: []
source: Algemene IT-architectuur- en beheerrichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Spraakverkeer over IP (VoIP) is real-time verkeer dat geen baat heeft bij herverzending: vertraagde of verloren pakketten leiden direct tot hakkende audio of wegvallende gesprekken. Een degelijk VoIP-ontwerp combineert netwerksegmentatie via een apart Voice VLAN, end-to-end Quality of Service (QoS) en een ruim berekend Power over Ethernet (PoE)-vermogensbudget op de access-switches.

## Netwerk-, QoS- en voedingseisen

VoIP bestaat grofweg uit signalering (zoals SIP op poort 5060/5061) en de eigenlijke mediastroom (RTP over UDP). Plaats IP-telefoons in een eigen Voice VLAN en gebruik LLDP-MED zodat de telefoon automatisch het juiste VLAN en de juiste QoS-markering ontvangt, terwijl een doorgeluste pc op dezelfde netwerkaansluiting in het Data VLAN blijft. Markeer en vertrouw QoS-waarden direct op de access-poort, zodat spraak voorrang krijgt zodra een uplink of WAN-verbinding druk is.

| Onderdeel | Ontwerpeis / Richtwaarde | Doel in het ontwerp |
| :--- | :--- | :--- |
| One-way latency | Maximaal 150 ms | Voorkomt merkbare vertraging in tweerichtingsgesprekken |
| Jitter | Maximaal 30 ms | Voorkomt robotachtig of hakkelend geluid |
| Packet loss | Maximaal 1% | Houdt spraak verstaanbaar (RTP gebruikt UDP) |
| QoS-markering RTP (audio) | DSCP EF (46) / CoS 5 | Krijgt strikte voorrang in de priority queue (LLQ) |
| QoS-markering SIP (signalering) | DSCP CS3 (24) of AF31 (26) / CoS 3 | Voorkomt dat oproepopbouw uitvalt bij congestie |
| PoE-voeding per bureautoestel | IEEE 802.3af (tot 15,4 W) of 802.3at | Centrale voeding + doorwerken bij stroomuitval via UPS |

## Rekenvoorbeeld bandbreedte en PoE-budget

```text safe
ONTWERPBEREKENING VOIP-VERDIEPING (36 WERKPLEKKEN)
==================================================
1. PoE-vermogensbudget access-switch (48-poorts PoE+)
   - 32x standaard IP-telefoon (802.3af klasse 2, max 7,0 W)  = 224 W
   -  4x receptietoestel met kleurenscherm (klasse 3, 15,4 W) =  61,6 W
   -  4x Wi-Fi AP op dezelfde switch (802.3at klasse 4, 25 W) = 100 W
   - Subtotaal aangesloten vermogen                           = 385,6 W
   - Groeimarge 20%                                           =  77,1 W
   - Benodigd switch PoE-budget                               = 462,7 W -> kies 740 W PSU

2. Bandbreedte WAN-uplink (G.711 codec, ~87 kbps incl. Ethernet/IP/UDP/RTP-overhead)
   - Gelijktijdige externe gesprekken (piek 30% van 36)       = 11 gesprekken
   - Benodigde spraakbandbreedte (duplex)                     = 11 * 87 kbps = 957 kbps (~1 Mbps)
   - Gereserveerde Priority Queue (LLQ) op WAN-router         = 2 Mbps (incl. 100% marge)
   - Signalering (SIP/TLS) queue                              = 256 kbps gegarandeerd

3. VLAN- en poortbeleid
   - VLAN 110 (Data, untagged) | VLAN 120 (Voice, tagged via LLDP-MED)
   - Switchpoort: trust DSCP alleen voor Voice VLAN; data-VLAN terugzetten naar DSCP 0
```

## Voorbeeld

Tijdens de oplevering van een nieuwe kantoorverdieping wordt het VoIP-ontwerp getoetst op PoE-belasting, VLAN-scheiding en QoS-prioritering.

```text output
[OPLEVERCHECK VOIP-INFRASTRUCTUUR - SW-ACC-V2]
Voice VLAN 120   : ACTIEF (LLDP-MED deelt VLAN 120 + DSCP 46 uit aan 36 toestellen)
PoE-verbruik     : 298,4 W actueel / 740 W beschikbaar (40% belast, UPS-gebackupt)
QoS WAN-beleid   : LLQ 2 Mbps voor EF (46) | 0 tail-drops in spraakwachtrij tijdens bulktest
Kwaliteitsmeting : Latency 18 ms | Jitter 2,4 ms | Packet loss 0,0% (MOS 4,3)
Resultaat        : VOLDOET AAN VOIP-ONTWERPEISEN
```

## Veelvoorkomende fouten

- **QoS alleen op de access-switch instellen en niet op de WAN-router**: juist de langzamere WAN-verbinding vormt de flessenhals; zonder uitgaande QoS-policy daar heeft markeren weinig zin.
- **DSCP-waarden van gebruikers-pc's blind vertrouwen**: applicaties of gebruikers op het Data VLAN kunnen verkeer als EF markeren en zo de spraakwachtrij verstoppen; reset altijd onvertrouwde data-markeringen naar `0`.
- **PoE-budget berekenen op typisch verbruik in plaats van maximale klasse**: bij herstart na een stroomstoring trekken alle toestellen tegelijk opstartvermogen, waardoor poorten kunnen uitvallen.
- **UPS op de patchkast vergeten**: zonder noodstroom op de PoE-switches vallen ook de nood- en receptietelefoons direct uit bij spanningsverlies.

## Controle achteraf

1. Controleer op de access-switch of alle telefoons via LLDP-MED in het Voice VLAN staan en een IP-adres uit de juiste DHCP-scope krijgen.
2. Controleer het actuele en maximale PoE-vermogen op de switch en verifieer dat minimaal 20% reservecapaciteit overblijft.
3. Voer een stresstest uit op de WAN-lijn (bijvoorbeeld een grote download/upload) terwijl een testgesprek loopt en controleer de QoS-queue-tellers op drops in de EF-wachtrij.
4. Bevestig dat de patchkast met PoE-switches en router op een geteste UPS met voldoende overbruggingstijd is aangesloten.

---
id: ontwerp-endpoint-patch-ring-compliance-doelen
title: Endpoint-patchontwerp met uitrolringen en compliance-doelen
category: ontwerp
subcategory: Continuiteit
description: Ontwerp voor gestructureerde uitrol van OS- en applicatiepatches op werkstations via testringen, onderhoudsvensters en meetbare SLA-doelen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Ontwerp, Patchmanagement, Endpointbeheer]
tags: [patchmanagement, patch-rings, deployment-rings, compliance, endpoints, sla, updates, pilotgroep, rollback, kwetsbaarheden, vulnerability]
wp: [B1-K2-W2, P2-K2-W1]
related: [patchmanagement-procedure, otap-straat-ontwikkel-test-acceptatie-productie, ontwerp-applicatie-otap-data-scheiding-rechten]
status: general
errorcodes: []
source: Algemene IT-architectuur- en beheerrichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongepatchte werkstations vormen een van de grootste aanvalsoppervlakken binnen een organisatie, terwijl het blind en gelijktijdig updaten van alle endpoints het risico geeft op massale uitval door een defecte update. Een patchontwerp met gefaseerde uitrolringen (*deployment rings*) en heldere compliance-doelen balanceert veiligheidssnelheid met bedrijfsstabiliteit.

## Opbouw van patchringen en compliance-SLA's

Verdeel alle beheerde endpoints (Windows, macOS, Linux en veelgebruikte applicaties zoals browsers en PDF-readers) in oplopende ringen. Elke ring bevat een representatieve mix van hardwaremodellen en zakelijke applicaties, zodat driver- of softwareconflicten vroegtijdig opvallen. Koppel duidelijke tijdslimieten aan de ernst van een kwetsbaarheid: een reguliere maandelijkse update volgt het volledige ringenschema, terwijl een actief misbruikte zero-day via een verkorte spoedroute (*expedite*) wordt uitgerold.

| Ring | Doelgroep | Aandeel vloot | Startmoment (regulier) | Go/No-Go criterium |
| :--- | :--- | :--- | :--- | :--- |
| Ring 0 (Canary) | IT-beheerders en testmachines | 2% tot 5% | Dag 0 (direct na release) | Geen blauwe schermen, login- of VPN-fouten na 48 uur |
| Ring 1 (Pilot) | Ambassadeurs uit elke afdeling | 10% tot 15% | Dag 3 | Minder dan 1% foutmeldingen op kernapplicaties |
| Ring 2 (Breed) | Standaard kantoorwerkstations | 70% tot 80% | Dag 7 | Compliance boven 95% binnen 14 dagen |
| Ring 3 (Kritiek) | Kiosk-, lab- of specialistische pc's | 5% tot 10% | Dag 12 (onderhoudsvenster) | Gecontroleerde herstart buiten werktijd |

## Ontwerpsjabloon patchbeleid en compliance-doelen

```text safe
ENDPOINT PATCH-ONTWERP (450 WERKSTATIONS)
=========================================
1. Ringindeling en aantallen
   - Ring 0 (IT/Test)      :  15 endpoints (alle 4 laptopmodellen vertegenwoordigd)
   - Ring 1 (Pilot)        :  55 endpoints (Finance, HR, Sales, Onderwijs, Servicedesk)
   - Ring 2 (Productie)    : 345 endpoints (reguliere laptops en desktops)
   - Ring 3 (Specials)     :  35 endpoints (balie-, lab- en productiewerkstations)

2. Compliance-doelen (SLA)
   - Kritieke zero-day (NCSC High/High) : >= 95% gepatcht binnen 72 uur (spoedring)
   - Beveiligingsupdates (maandelijks)  : >= 95% gepatcht binnen 14 dagen
   - Overige kwaliteitsupdates          : >= 90% gepatcht binnen 21 dagen
   - Herstartbeleid                     : Gebruiker mag max 3 dagen uitstellen; daarna verplicht

3. Pauze- en terugdraaicriteria (Pause / Rollback)
   - Automatisch pauzeren als > 2% van Ring 0/1 faalt op installatie of boot.
   - Rollback-procedure gedocumenteerd voor OS-updates en browser/driverpakketten.
   - Stale devices (> 30 dagen offline): quarantaine-beleid of verplichte scan bij terugkeer.
```

## Voorbeeld

Twee weken na Patch Tuesday genereert het endpoint-beheerplatform (zoals Intune, WSUS of een RMM-tool) het maandelijkse compliance-rapport.

```text output
[PATCH COMPLIANCE RAPPORT - CYCLUS 2026-11]
Totaal actieve endpoints : 450 (waarvan 12 langer dan 14 dagen offline)
Ring 0 (15)  : 100,0% compliant | 0 incidenten
Ring 1 (55)  :  98,2% compliant | 1 driverwaarschuwing opgelost voor Ring 2
Ring 2 (345) :  96,5% compliant | 12 endpoints in uitstelvenster / offline
Ring 3 (35)  :  94,3% compliant | 2 lab-pc's gepland voor onderhoud zaterdag 06:00
Totaalscore  :  96,7% compliant (SLA-doel: >= 95% binnen 14 dagen -> BEHAALD)
```

## Veelvoorkomende fouten

- **Alleen IT-laptops in de pilotgroep zetten**: IT gebruikt vaak andere software en rechten dan bijvoorbeeld Finance of de receptie, waardoor zakelijke regressies pas in de brede uitrol zichtbaar worden.
- **Alleen het besturingssysteem patchen en third-party applicaties vergeten**: browsers, Java, VPN-clients en PDF-tools zijn veelvoorkomende aanvalsroutes en horen in hetzelfde ringenmodel.
- **Onbeperkt uitstel van herstarts toestaan**: updates worden pas actief na een reboot; zonder afgedwongen deadline blijft een groot deel van de vloot in status *Pending Reboot* hangen.
- **Offline apparaten ongemerkt uit de rapportage laten vallen**: reserve-laptops of langdurig uitstaande systemen lijken de score te drukken of te verhullen; registreer ze apart en patch ze direct bij netwerktoegang.

## Controle achteraf

1. Controleer of elk actief hardwaretype en elke kritieke afdelingsapplicatie is vertegenwoordigd in Ring 0 of Ring 1.
2. Verifieer in de beheerconsole of de herstartdeadline en pauzeregels daadwerkelijk zijn toegewezen aan de juiste apparaatgroepen.
3. Vergelijk de patch-rapportage met een onafhankelijke kwetsbaarhedenscan om blinde vlekken (zoals niet-beheerde endpoints of derde-partijsoftware) op te sporen.
4. Evalueer na elke maandelijkse cyclus de niet-compliante apparaten en los terugkerende installatiefouten structureel op.

---
id: ontwerp-disaster-recovery-failback-terugkeerplan
title: Disaster recovery failback- en terugkeerplan ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Gestructureerd ontwerpsjabloon voor het veilig terugbrengen van systemen en data van een uitwijklocatie naar de primaire productielocatie.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Ontwerp, Disaster Recovery, Continuiteit]
tags: [disaster-recovery, failback, failover, terugkeerplan, rpo, rto, replicatie, bcp, continuiteit, uitwijk, synchronisatie, fallback]
wp: [P2-K1-W1, P2-K2-W1]
related: [disaster-recovery-plan-bcp-sjabloon, capaciteitsplanning, ontwerp-applicatie-otap-data-scheiding-rechten, ontwerp-endpoint-patch-ring-compliance-doelen]
status: general
errorcodes: []
source: Algemene IT-architectuur- en beheerrichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel Disaster Recovery-plannen beschrijven uitgebreid hoe een organisatie bij een calamiteit overschakelt naar een uitwijklocatie (*failover*), maar vergeten hoe men veilig terugkeert zodra de primaire locatie hersteld is (*failback*). Zonder uitgewerkt terugkeerplan ontstaat groot risico op dataverlies, split-brain databases of een tweede ongeplande storing tijdens het terugverhuizen.

## Randvoorwaarden voor gecontroleerde failback

Een failback is geen noodactie onder tijdsdruk, maar een geplande onderhoudsoperatie. Voer een failback pas uit wanneer de oorzaak van de oorspronkelijke storing volledig is verholpen en de primaire infrastructuur stabiel heeft gedraaid. De belangrijkste technische stap is *omgekeerde replicatie* (van uitwijk naar primair) met een duidelijke delta-synchronisatie, gevolgd door een korte gecontroleerde schrijfpauze (*freeze*) zodat de RPO tijdens de overgang nul is.

| Fase | Doel | Kritische aandachtspunten |
| :--- | :--- | :--- |
| 1. Stabilisatie primair | Primaire hardware, stroom, koeling en netwerk valideren | Oorzaak opgelost; oude VM's geïsoleerd houden tegen split-brain |
| 2. Reverse replication | Wijzigingen sinds failover terugsynchroniseren naar primair | Bandbreedte bewaken; integriteit en diskruimte verifiëren |
| 3. Gepland cutover-venster | Schrijfverkeer bevriezen en laatste delta kopiëren | Gebruikers vooraf informeren; schone database-afsluiting |
| 4. Opstart & omschakeling | Diensten in juiste volgorde starten en DNS/routing omzetten | Volgorde: AD/DNS -> Database -> Applicatie -> Web/Proxy |
| 5. Validatie & herstel DR | Functionele test + oorspronkelijke replicatie weer aanzetten | Zonder herstelde DR-replicatie is de omgeving opnieuw kwetsbaar |

## Ontwerpsjabloon terugkeerplan (Failback)

```text safe
FAILBACK-TERUGKEERPLAN (VAN UITWIJK SITE-B NAAR PRIMAIR SITE-A)
===============================================================
1. Go/No-Go voorwaarden vooraf
   - [ ] Root cause van calamiteit op Site-A vastgesteld en definitief opgelost
   - [ ] Site-A 48 uur stabiel op noodstroom, koeling, storage en kernnetwerk
   - [ ] Verouderde VM's op Site-A losgekoppeld of opgeschoond (geen split-brain)
   - [ ] Actuele back-up gemaakt van de draaiende systemen op Site-B (vangnet)

2. Replicatie- en cutover-stappen (gepland onderhoudsvenster: zondag 02:00-06:00)
   - T-24u : Reverse replication starten (Site-B -> Site-A) tot achterstand < 5 min
   - T-00  : Onderhoudsmelding actief; applicaties op Site-B gecontroleerd stoppen
   - T+10m : Laatste delta-sync naar Site-A uitvoeren en afronding verifiëren (RPO = 0)
   - T+25m : Diensten op Site-A starten in afhankelijkheidsvolgorde (IAM -> DB -> App)
   - T+45m : DNS-records (TTL vooraf verlaagd naar 60s) en loadbalancer omzetten naar Site-A

3. Abort-criteria (wanneer terug naar Site-B)
   - Database-integriteitscheck faalt of kritieke applicatie start niet binnen T+90m.
   - Actie bij abort: DNS blijft op Site-B, diensten op Site-B herstarten (schone staat).

4. Afronding
   - Replicatierichting herstellen naar normaal (Site-A -> Site-B) en eerste sync testen.
```

## Voorbeeld

Na herstel van een stroom- en koelingsstoring in het primaire datacenter wordt de geplande failback uitgevoerd en gelogd.

```text output
[UITVOERINGSLOG FAILBACK - SITE-B NAAR SITE-A]
02:00 | Freeze gestart: ERP- en portaalservices op Site-B netjes gestopt
02:14 | Finale delta-sync voltooid: 412 MB overgezet, checksum OK (0 dataverlies)
02:28 | Opstart Site-A: DC01, SQL-PRD01 en APP-PRD01 online zonder foutmeldingen
02:39 | DNS/Loadbalancer omgezet naar Site-A; rooktest door key-users geslaagd
03:15 | Normale DR-replicatie (Site-A -> Site-B) hervat; RPO-doel (15 min) hersteld
Status: FAILBACK GESLAAGD BINNEN ONDERHOUDSVENSTER
```

## Veelvoorkomende fouten

- **Primaire servers te vroeg weer aanzetten op het productienetwerk**: oude VM's met verouderde data reageren dan naast de uitwijkomgeving, wat split-brain en datacorruptie veroorzaakt.
- **Geen volledige back-up maken vóór de failback**: als er tijdens de terugsynchronisatie iets misgaat, ontbreekt een veilig herstelpunt.
- **DNS-TTL vergeten vooraf te verlagen**: bij een TTL van 3600 seconden of langer blijven clients na de cutover nog een uur verkeer naar de oude uitwijklocatie sturen.
- **Vergeten de normale replicatie (primair naar uitwijk) weer in te schakelen**: de omgeving draait weer op de primaire locatie, maar zonder actieve uitwijkbescherming bij een volgende storing.

## Controle achteraf

1. Voer met kerngebruikers een functionele rooktest uit (inloggen, mutatie aanmaken, rapport draaien en externe koppelingen testen).
2. Verifieer dat geen enkel systeem meer schrijft naar databases of shares op de uitwijklocatie.
3. Controleer of de reguliere back-ups en DR-replicatie van primair naar uitwijk weer succesvol draaien binnen de vastgestelde RPO.
4. Evalueer het verloop van failover en failback in een korte nabespreking en werk tijdsinschattingen en contactgegevens in het DR-plan bij.
