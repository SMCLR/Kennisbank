---
id: ontwerp-firewall-regelmatrix-sjabloon
title: Firewall-regelmatrix ontwerpen en documenteren
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpsjabloon en werkwijze om firewallregels gestructureerd vast te leggen met bron, doel, poort, zakelijke eigenaar en vervaldatum.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Netwerkontwerp]
tags: [firewall, regelmatrix, access-control, least-privilege, netwerksegmentatie, audit, levenscyclus, documentatie]
wp: [P2-K1-W1, B1-K2-W1]
related: [netwerkdocumentatie-kabelplan, wijzigingsbeheer-rfc-sjabloon, ontwerp-netwerk-overzicht-portmapping-sjabloon, ontwerp-beveiligingsbaseline-checklist-nieuwe-server]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een firewall-regelset groeit in de praktijk vaak organisch mee met projecten, migraties en tijdelijke leverancierstoegang. Zonder een centrale regelmatrix weten beheerders na een jaar niet meer waarom een poort openstaat of welke applicatie geraakt wordt bij het opruimen ervan. Een gestructureerde firewall-regelmatrix koppelt elke technische regel aan een aantoonbare bedrijfsbehoefte, een eigenaar en een periodieke herbeoordeling.

## Ontwerpprincipes en afwegingen

Een goede regelmatrix volgt het principe van *default deny* en *least privilege*: alleen expliciet benodigde verkeersstromen worden toegestaan op basis van specifieke IP-adressen of objectgroepen, protocollen en poorten. Vermijd brede `ANY`-regels en koppel tijdelijke uitzonderingen altijd aan een harde vervaldatum. Daarnaast moet de volgorde in de matrix overeenkomen met de evaluatievolgorde van de firewall, zodat schaduwregels (shadowed rules) direct opvallen.

| Kolom in regelmatrix | Verplicht | Richtlijn voor invulling | Risico bij weglaten |
| --- | --- | --- | --- |
| Regel-ID en RFC | Ja | Unieke code gekoppeld aan wijzigingsnummer | Onvindbare herkomst bij incident of audit |
| Bron en doel (zone + object) | Ja | Specifieke subnetten, hosts of FQDN-objecten | Onbedoeld brede toegang tussen VLANs |
| Service, protocol en poort | Ja | Exact protocol (TCP/UDP) en poortnummer | Lateral movement via onnodige beheerpoorten |
| Actie en logging | Ja | Allow of Deny met expliciete logkeuze | Blinde vlekken bij forensisch onderzoek |
| Eigenaar en reden | Ja | Naam/rol applicatie-eigenaar + korte toelichting | Niemand durft verouderde regels te verwijderen |
| Vervaldatum / reviewdatum | Ja | Einddatum bij tijdelijk, anders jaarlijkse review | Regelset vervuilt en vergroot aanvalsoppervlak |

## Aanpak en sjabloon

Stel de regelmatrix op als bron van waarheid voordat je wijzigingen doorvoert op de firewall. Werk bij voorkeur met benoemde adres- en serviceobjecten in plaats van losse IP-adressen, zodat een servermigratie op één plek kan worden aangepast. Plan elk kwartaal een opruimronde op basis van hitcounts (regels zonder verkeer in de laatste 90 dagen) en verstreken vervaldatums.

```text safe
Sjabloon Firewall-regelmatrix (versiebeheer in Git of CMDB)
============================================================
Firewall / Cluster : [Naam, bijv. FW-CORE-01]
Beheerder          : [Team Infrastructuur]
Laatste review     : [JJJJ-MM-DD]

| ID    | RFC      | Bronzone   | Bronobject        | Doelzone | Doelobject       | Poort/Proto | Actie | Log | Eigenaar     | Verval/Review | Reden                         |
|-------|----------|------------|-------------------|----------|------------------|-------------|-------|-----|--------------|---------------|-------------------------------|
| FW001 | RFC-1012 | VLAN-APP   | GRP-AppServers    | VLAN-DB  | SRV-SQL-01       | TCP/1433    | Allow | Ja  | A. de Vries  | 2027-01-15    | ERP-applicatie naar SQL-DB    |
| FW002 | RFC-1045 | VLAN-MGMT  | GRP-JumpHosts     | VLAN-SRV | NET-Servers      | TCP/22,3389 | Allow | Ja  | Team Infra   | 2027-01-15    | Beheer via hardened jumphost  |
| FW003 | RFC-1104 | VPN-LEV    | IP-LeverancierX   | VLAN-APP | SRV-ERP-01       | TCP/443     | Allow | Ja  | B. Jansen    | 2026-12-31    | Tijdelijke migratie-support   |
| FW999 | BASELINE | ANY        | ANY               | ANY      | ANY              | ANY         | Deny  | Ja  | Team Sec     | Permanent     | Expliciete cleanup-regel      |
```

## Voorbeeld

Een Nederlandse zorginstelling met 350 medewerkers herstructureert haar netwerksegmentatie tussen het werkplek-VLAN, het ECD-applicatiesegment en een apart medisch IoT-segment. Tijdens een audit bleken 48 firewallregels geen eigenaar te hebben, waaronder een oude `ANY`-regel voor een leverancier uit 2023. Met de nieuwe matrix worden alle regels opnieuw gevalideerd en voorzien van een reviewdatum.

```text output
Resultaat firewall-opschoning Zorginstelling Oost (kwartaalreview):
- Totaal bestaande regels voor review     : 112
- Regels met 0 hits in laatste 90 dagen   : 29 (uitgeschakeld na akkoord eigenaar)
- Tijdelijke leveranciersregels verlopen  : 7  (direct verwijderd op vervaldatum)
- Samengevoegd via objectgroepen          : 18 regels teruggebracht naar 6
- Nieuwe actieve regelset                 : 64 regels (100% met eigenaar en RFC)

Voorbeeld vastgelegde kritieke regel:
- ID: FW014 | RFC-2026-088 | Bron: VLAN-WERKPLEK (10.20.0.0/22)
- Doel: VLAN-APP -> SRV-ECD-WEB01 (10.40.10.12) | TCP/443 | Allow | Log: Ja
- Eigenaar: Functioneel beheerder ECD | Review: 2027-06-01
```

## Veelvoorkomende fouten

- **Tijdelijke regels zonder einddatum aanmaken**: poorten voor een eenmalige leveranciersinterventie blijven jarenlang openstaan omdat niemand een herinnering ontvangt.
- **Alleen op IP-adres documenteren zonder context**: wanneer een server wordt vervangen of hernummerd, is niet meer te herleiden welke dienst afhankelijk was van de regel.
- **Geen logging aanzetten op de afsluitende deny-regel**: zonder logregels op de cleanup-rule kost troubleshooting bij legitiem geblokkeerd verkeer onnodig veel tijd en blijven scans onopgemerkt.
- **Matrix niet synchroniseren met de daadwerkelijke firewallconfiguratie**: noodwijzigingen die direct op de firewall worden gezet zonder RFC maken het document binnen enkele weken onbetrouwbaar.

## Controle achteraf

- Controleer of elke actieve firewallregel een gekoppeld RFC-nummer, een zakelijke eigenaar en een review- of vervaldatum bevat.
- Verifieer dat er geen ongedocumenteerde `ANY`-regels of dubbel overlappende schaduwregels in de regelset voorkomen.
- Vergelijk periodiek een export van de live firewallconfiguratie met de vastgelegde regelmatrix om configuratiedrift te signaleren.
- Bevestig dat verlopen tijdelijke regels binnen vijf werkdagen na de vervaldatum worden gedeactiveerd en na een observatieperiode definitief worden verwijderd.
---
id: ontwerp-patching-matrix-servergroepen-sjabloon
title: Patchmatrix en herstartvolgorde voor serverlagen ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Praktisch sjabloon om servers in patchringen te verdelen en de juiste stop-, patch- en herstartvolgorde voor afhankelijke lagen vast te leggen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheer, Continuiteit]
tags: [patching, onderhoudsvenster, herstartvolgorde, servergroepen, patchringen, afhankelijkheden, beschikbaarheid, continuiteit]
wp: [B1-K2-W1, B1-K2-W2]
related: [onderhoudsvenster-patchplanning-sjabloon, service-afhankelijkhedenkaart, rollback-plan-triggers-tijdsbox, ontwerp-wijzigingsplan-impact-terugval-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het tegelijkertijd herstarten van domeincontrollers, databaseservers en applicatieservers leidt vrijwel altijd tot vastlopende diensten, corrupte wachtrijen of mislukte authenticatie. Een patchmatrix met expliciete herstartvolgorde voorkomt verstoringen tijdens maandelijkse beveiligingsupdates en maakt onderhoud voorspelbaar, herhaalbaar en overdraagbaar aan collega's.

## Ontwerpprincipes en afwegingen

Goed patchontwerp combineert twee dimensies: **risicospreiding via patchringen** (eerst test, dan pilot, daarna productie in golven) en **technische volgorde op basis van afhankelijkheden** (eerst de onderliggende laag weer gezond online voordat afhankelijke lagen starten). Bij redundante paren (zoals twee domeincontrollers of een SQL-cluster) mogen beide nodes nooit in dezelfde patchgolf vallen.

| Patchring / Golf | Doelgroep servers | Moment na release | Belangrijkste regel |
| --- | --- | --- | --- |
| Ring 0 (Lab/Test) | Test- en acceptatieservers | Dag 1 tot 3 | Eerste controle op brekende OS- of applicatiepatches |
| Ring 1 (Pilot) | Niet-kritieke productie + 1e node van HA-paren | Dag 4 tot 7 | Validatie onder echte belasting met snelle terugval |
| Ring 2 (Productie A) | Primaire infrastructuur, databases, kernapplicaties | Dag 8 tot 12 | Strikte laagvolgorde: AD/DNS -> DB -> App -> Web |
| Ring 3 (Productie B) | Tweede nodes van HA-paren en uitwijkservers | Dag 13 tot 14 | Pas starten nadat Ring 2 minimaal 24 uur stabiel draait |

## Aanpak en sjabloon

Breng eerst per keten in kaart welke server afhankelijk is van welke andere server. Leg vervolgens per servergroep vast hoe de diensten netjes worden gestopt, welke pre-patch snapshot of back-up vereist is, in welke volgorde de herstart plaatsvindt en welke functionele rooktest (smoke test) bevestigt dat de laag weer beschikbaar is.

```text safe
Sjabloon Patchmatrix en Herstartvolgorde
=========================================
Onderhoudsvenster : [Bijv. elke 3e donderdag 20:00 - 23:00]
Patchbeheerder    : [Naam / Team]
Noodcontact       : [Naam + telefoonnummer]

Volgorde bij herstart (bottom-up opstarten):
Stap 1 - Infrastructuurbasis (DC01 / DNS / NTP) -> wacht op AD-replicatie & DNS-resolutie
Stap 2 - Databaselaag (SQL-01)                  -> wacht op DB-engine online + connectietest
Stap 3 - Applicatielaag (APP-01, APP-02)        -> herstart applicatieservices + API-healthcheck
Stap 4 - Web- en proxy-laag (WEB-01, PROXY-01)  -> controleer HTTPS-eindpunt en gebruikerslogin

| Groep  | Hostnaam  | Rol            | Ring   | Afhankelijk van | Pre-actie         | Validatie na reboot            |
|--------|-----------|----------------|--------|-----------------|-------------------|--------------------------------|
| G1-INF | DC-01     | Domain Ctrl    | Ring 2 | Geen            | System State BKP  | dcdiag + DNS query geslaagd    |
| G1-INF | DC-02     | Domain Ctrl    | Ring 3 | DC-01 online    | System State BKP  | repadmin /replsummary 0 fouten |
| G2-DB  | SQL-01    | ERP Database   | Ring 2 | DC-01           | DB full + snapshot| SQL Service Running + query OK |
| G3-APP | APP-01    | ERP Appserver  | Ring 2 | SQL-01, DC-01   | Stop batchjobs    | Service Up + health endpoint   |
| G4-WEB | WEB-01    | Portaal / IIS  | Ring 2 | APP-01          | Drain loadbalanc. | HTTP 200 op /health + login    |
```

## Voorbeeld

Een middelgrote gemeente met 28 Windows- en Linux-servers voor het zaaksysteem en burgerportaal had maandelijks last van vastlopende applicatiekoppelingen na Windows Update. Door het zaaksysteem op te delen in vier afhankelijke groepen en `DC-01` en `DC-02` in verschillende golven te plaatsen, daalde het aantal incidenten na patchavonden naar nul.

```text output
Uitvoering patchavond Gemeente Rivierland (donderdag 20:00 - 22:15):
- 20:00 | Pre-check: back-upstatus groen, VM-snapshots gemaakt voor APP-01 en WEB-01
- 20:10 | Golf 1 (DC-01): gepatcht en herstart -> DC-02 ving authenticatie naadloos op
- 20:25 | Validatie DC-01: DNS, Kerberos en AD-replicatie zonder fouten
- 20:30 | Golf 2 (SQL-01): applicatieservices op APP-01 eerst netjes gestopt, SQL gepatcht
- 20:55 | Validatie SQL-01: database online, connectietest vanaf APP-01 geslaagd
- 21:00 | Golf 3 (APP-01): gepatcht en herstart -> koppeling met SQL-01 direct actief
- 21:25 | Golf 4 (WEB-01): gepatcht en herstart -> burgerportaal en DigiD-callback getest
- 21:45 | Functionele rooktest door functioneel beheerder: zaak aanmaken + PDF-export OK
- 22:00 | Monitoring stabiel, onderhoudsvenster gesloten en snapshots verwijderd na 48 uur
```

## Veelvoorkomende fouten

- **Alle domeincontrollers tegelijk herstarten**: applicaties verliezen Kerberos-authenticatie en DNS-resolutie, waardoor services bij het opstarten in een foutstatus blijven hangen.
- **VM-snapshots gebruiken voor Active Directory of zware databases zonder toepassing**: een snapshot-terugrol op een domeincontroller veroorzaakt USN-rollback en verbroken AD-replicatie.
- **Alleen controleren of de server weer pingt**: een bereikbare server betekent niet dat de database, webservice of achtergrondtaken daadwerkelijk functioneren.
- **Snapshots na afloop vergeten op te ruimen**: openstaande hypervisor-snapshots laten de opslag vollopen en veroorzaken dagen later ernstige prestatieproblemen.

## Controle achteraf

- Controleer of elke productieserver is ingedeeld in een patchring en gekoppeld is aan een expliciete opstartvolgorde.
- Verifieer dat redundante serverparen (zoals DC's, firewalls en cluster-nodes) gespreid over verschillende patchgolven staan.
- Bevestig dat voor elke laag een meetbare rooktest is vastgelegd die verder gaat dan alleen een ping- of poortcontrole.
- Controleer na 24 tot 48 uur of tijdelijke snapshots zijn verwijderd en of het patchcompliancerapport 100 procent dekt.
---
id: ontwerp-calamiteitenkaart-contactlijst-sjabloon
title: IT-calamiteitenkaart en buiten-kantoortijden contactmatrix opstellen
category: ontwerp
subcategory: Continuiteit
description: Sjabloon voor een compacte, ook offline beschikbare IT-calamiteitenkaart met escalatiepaden, sleutelrollen en externe contactgegevens.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Continuiteit, Governance]
tags: [calamiteitenkaart, incidentresponse, escalatie, bereikbaarheid, offline, bcp, contactmatrix, crisisbeheer]
wp: [P2-K2-W1, B1-K2-W2]
related: [disaster-recovery-plan-bcp-sjabloon, ontwerp-datalek-beoordelingsmatrix-sjabloon, service-afhankelijkhedenkaart]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een ransomware-aanval, grote stroomstoring of uitval van het cloudplatform zijn SharePoint, e-mail en het interne ticketsysteem vaak onbereikbaar. Juist op dat moment moet iedere beheerder direct weten wie gebeld moet worden, in welke volgorde wordt geëscaleerd en welke contractnummers leveranciers vragen. Een compacte IT-calamiteitenkaart biedt die informatie zowel digitaal als fysiek offline.

## Ontwerpprincipes en afwegingen

Een calamiteitenkaart mag geen lijvig beleidsdocument van dertig pagina's zijn; het moet binnen dertig seconden bruikbaar zijn onder hoge druk. Beperk de kaart daarom tot maximaal twee A4-pagina's met uitsluitend actuele rollen, telefoonnummers, escalatiedrempels en eerste acties. Zorg voor een secundair communicatiekanaal dat onafhankelijk is van het bedrijfsnetwerk (bijvoorbeeld reguliere mobiele telefonie of een vooraf ingerichte noodgroep).

| Onderdeel op calamiteitenkaart | Inhoud | Waarom onmisbaar bij uitval |
| --- | --- | --- |
| Interne escalatieladder | 1e lijn, senior beheerder, IT-manager, directie | Voorkomt twijfel wie beslissingen mag nemen |
| Externe partners en SLA-codes | ISP, MSP, datacenter, CERT/CSIRT, verzekeraar | Leveranciers vragen direct naar klant- of contractnummer |
| Wettelijke en meldcontacten | FG/Privacy Officer, Autoriteit Persoonsgegevens, politie | Versnelt afhandeling bij datalek of cybercrime |
| Eerste 15-minuten checklist | Isoleren, loggen, tijdstip vastleggen, crisisoverleg | Voorkomt paniekacties die forensisch bewijs vernietigen |

## Aanpak en sjabloon

Stel de calamiteitenkaart op vanuit rollen (met primaire en vervangende contactpersoon) in plaats van slechts één naam. Druk de kaart geplastificeerd af voor de serverruimte en receptie, bewaar een versleutelde PDF op de zakelijke telefoons van sleutelfunctionarissen en spreek een vast kwartaalmoment af om telefoonnummers en contractnummers te controleren.

```text safe
IT-CALAMITEITENKAART (OFFLINE VERSIE - MAX 2 A4)
================================================
Organisatie : [Naam organisatie]      Versie / Datum : [v2.4 / 2026-12-01]
Noodlocatie : [Adres / fysiek verzamelpunt crisisoverleg]
Brugnummer  : [Alternatief telefoonnummer buiten eigen VoIP-centrale]

1. INTERNE ESCALATIEMATRIX (24/7)
| Niveau | Rol                     | Primair (Naam + Mobiel) | Vervanger (Naam + Mobiel) | Escalatie bij |
|--------|-------------------------|-------------------------|---------------------------|---------------|
| L1     | Piketdienst IT          | [Naam] - 06-XXXXXXXX    | [Naam] - 06-XXXXXXXX      | Elke P1-storing |
| L2     | Lead Infrastructuur     | [Naam] - 06-XXXXXXXX    | [Naam] - 06-XXXXXXXX      | >30 min uitval |
| L3     | IT-Manager / CISO       | [Naam] - 06-XXXXXXXX    | [Naam] - 06-XXXXXXXX      | Security / datalek |
| L4     | Directie / Crisislead   | [Naam] - 06-XXXXXXXX    | [Naam] - 06-XXXXXXXX      | Bedrijfsstilstand |

2. EXTERNE SLEUTELCONTACTEN
| Partner           | Dienst               | 24/7 Telefoon    | Klant-/Contractnr |
|-------------------|----------------------|------------------|-------------------|
| ISP Zakelijk      | Glasvezel + BGP      | 0800-XXXXXXX     | KL-0001234        |
| Security Partner  | SOC / Incident Resp. | 088-XXXXXXXX     | SOC-99887         |
| Datacenter / MSP  | Remote Hands         | 020-XXXXXXXX     | DC-44556          |
| Cyberverzekeraar  | 24/7 Incidentlijn    | 0800-XXXXXXX     | POL-2026-778      |

3. EERSTE 5 ACTIES BIJ VERMOEDEN CYBERINCIDENT
[ ] Noteer exact tijdstip, eerste waarneming en betrokken systemen op papier.
[ ] Trek bij ransomware netwerkkabel los (niet direct uitschakelen i.v.m. geheugenbewijs).
[ ] Bel L2 en L3 via mobiele telefoon (gebruik geen mogelijk gecompromitteerde mail/chat).
[ ] Informeer SOC/Incident Response partner met contractnummer.
[ ] Start logboek: wie beslist wat en op welk tijdstip.
```

## Voorbeeld

Een regionale onderwijsstichting met zes scholen ondervindt op zondagavond om 21:15 uur een volledige uitval van de centrale Microsoft 365- en netwerkomgeving door een verdachte aanmelding op een beheeraccount. Omdat Teams en e-mail direct worden geblokkeerd voor onderzoek, gebruikt de piketbeheerder de geplastificeerde calamiteitenkaart thuis om binnen tien minuten de crisisgroep via reguliere telefonie bijeen te brengen.

```text output
Tijdlijn inzet calamiteitenkaart Onderwijsstichting Noord:
- 21:15 | SOC-alert via SMS bij piketbeheerder (L1): verdachte admin-activiteit
- 21:18 | L1 pakt offline kaart en belt L2 (Lead Infra) en L3 (CISO) op mobiel
- 21:22 | Crisisoverleg op extern brugnummer; geen gebruik van eigen Teams-omgeving
- 21:26 | Externe IR-partner gebeld met contractnr SOC-99887; directe intake gestart
- 21:35 | FG telefonisch geïnformeerd voor 72-uurs datalekbeoordeling
- 22:10 | Incident ingedamd; maandagochtend 07:30 communicatie naar schooldirecteuren
Resultaat: geen kostbare tijd verloren aan zoeken naar nummers of contractcodes.
```

## Veelvoorkomende fouten

- **De calamiteitenkaart alleen opslaan op SharePoint of de eigen fileserver**: zodra het netwerk of de identity-provider uitvalt, is de kaart zelf onbereikbaar.
- **Alleen vaste kantoornummers of Teams-links opnemen**: bij een VoIP- of internetstoring werken interne doorkiesnummers niet meer.
- **Geen vervangers (back-uppersonen) benoemen**: als de enige vermelde beheerder op vakantie of onbereikbaar is, stokt de hele escalatieketen.
- **Verouderde nummers en uit dienst getreden medewerkers laten staan**: zonder periodieke controle blijkt de kaart op het kritieke moment onbruikbaar.

## Controle achteraf

- Controleer of de calamiteitenkaart zowel fysiek (serverruimte, directiekamer, piketmap) als offline op mobiele apparaten beschikbaar is.
- Test halfjaarlijks met een korte belproef of alle vermelde interne en externe noodnummers nog actief zijn.
- Verifieer dat gevoelige gegevens op de kaart (zoals klantnummers en privé-mobiele nummers) niet op publieke plekken hangen, maar veilig binnen bereik van bevoegden liggen.
- Koppel het bijwerken van de kaart aan het in- en uitdiensttredingsproces van IT-personeel en leverancierswissels.
---
id: ontwerp-netwerk-overzicht-portmapping-sjabloon
title: Switch-portmapping en patchpaneel-registratiesjabloon opzetten
category: ontwerp
subcategory: Documentatie
description: Praktisch registratiesjabloon voor patchpanelen, switchpoorten, VLAN-toewijzing en PoE-profielen om foutloos fysiek netwerkbeheer te borgen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Netwerkontwerp, Documentatie]
tags: [portmapping, patchpaneel, switch, bekabeling, vlan, poe, netwerkdocumentatie, patchkast]
wp: [P2-K1-W1, B1-K2-W1]
related: [netwerkdocumentatie-kabelplan, ontwerp-firewall-regelmatrix-sjabloon, operational-readiness-acceptatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ongedocumenteerde patchkast leidt bij storingen of verbouwingen tot gokwerk, per ongeluk losgetrokken uplinks en onveilige switchpoorten die open blijven staan. Met een strakke switch-portmapping en patchpaneel-registratie weet elke beheerder binnen enkele seconden welke wandcontactdoos op welke switchpoort zit, welk VLAN actief is en hoeveel PoE-vermogen wordt afgenomen.

## Ontwerpprincipes en afwegingen

Een betrouwbare portmapping volgt een eenduidige naamgevingsconventie van wandcontactdoos tot switchpoort. Gebruik consistente kleurcodering voor patchkabels (bijvoorbeeld blauw voor werkplekken, geel voor access points, rood voor uplinks/beheer) en schakel ongebruikte switchpoorten administratief uit (`shutdown`) in een geïsoleerd parkeer-VLAN. Werk bij grotere omgevingen bij voorkeur vanuit een centrale tool (zoals NetBox) of een versiebeheerd registratieblad per patchkast.

| Veld in portmapping | Beschrijving | Praktische waarde bij beheer |
| --- | --- | --- |
| Patchpaneel en poort | Bijv. `PP01-14` gekoppeld aan ruimtecode | Directe fysieke tracering zonder kabels te volgen |
| Switch en interface | Bijv. `SW-K1-02 / Gi1/0/14` | Exacte koppeling tussen fysieke en logische configuratie |
| Modus en VLAN(s) | Access (untagged) of Trunk (native + tagged) | Voorkomt verkeerde segmentatie bij verplaatsen apparatuur |
| PoE en profiel | Uit, 802.3af/at/bt en maximaal wattage | Bewaakt het totale PoE-budget van de switch |
| Aangesloten apparaat | Type, asset-ID of kamer/werkpleknummer | Voorkomt dat kritieke apparatuur (camera, AP, pin) uitvalt |

## Aanpak en sjabloon

Documenteer elke patchkast afzonderlijk en begin met de uplinks en vaste infrastructuur (access points, camera's, printers, telefonie) voordat je reguliere werkplekpoorten vastlegt. Vul het sjabloon direct bij na elke fysieke patchwijziging en voorzie elke kabel aan beide uiteinden van een leesbaar label.

```text safe
Sjabloon Switch-Portmapping en Patchpaneelregistratie
=====================================================
Locatie / Patchkast : [Hoofdkantoor - MER-01 / Rack 1]
Switch              : [SW-MER01-ACC01 (48-poorts PoE+ 740W)]
Beheer-IP           : [10.99.10.21]   Laatst gecontroleerd: [2026-12-01]

| Switchpoort | Patchpaneel | Ruimte / Doos | Status  | Modus  | VLAN(s)        | PoE     | Apparaat / Omschrijving        |
|-------------|-------------|---------------|---------|--------|----------------|---------|--------------------------------|
| Gi1/0/1     | PP01-01     | R1.04 / WCD01 | Up      | Access | V10-Werkplek   | Uit     | Werkplek 1.04-A                |
| Gi1/0/2     | PP01-02     | R1.04 / WCD02 | Down    | Access | V999-Parking   | Uit     | Ongebruikt (admin shutdown)    |
| Gi1/0/12    | PP01-12     | Hal 1 / Plaf. | Up      | Trunk  | V99(N),V10,V50 | PoE+15W | AP-BG-01 (WiFi Access Point)   |
| Gi1/0/24    | PP01-24     | Receptie      | Up      | Access | V30-IoT-Sec    | PoE 8W  | CAM-ENTREE-01 (IP-camera)      |
| Te1/1/1     | FIBER-01    | Core Rack 2   | Up      | Trunk  | ALL-ALLOWED    | N.v.t.  | Uplink naar SW-CORE-01 Te1/0/1 |
| Te1/1/2     | FIBER-02    | Core Rack 2   | Up      | Trunk  | ALL-ALLOWED    | N.v.t.  | Redundante uplink (LACP Po1)   |
```

## Voorbeeld

Een MKB-productiebedrijf met een kantoorgedeelte en een bedrijfshal breidt uit met tien nieuwe WiFi-access points en zes IP-camera's. Door vooraf de portmapping van de twee patchkasten bij te werken, ontdekt de beheerder op tijd dat switch `SW-HAL-01` al op 82 procent van zijn PoE-budget zit en dat zes ongebruikte poorten nog in het kantoor-VLAN stonden.

```text output
Controle-overzicht Patchkast SER-HAL01 (48-poorts PoE+ switch, budget 370 W):
- Actieve werkplekpoorten (V10-Kantoor)   : 18 poorten (PoE: 0 W)
- Access Points (V99-Mgmt + V10/V50)      :  8 poorten (PoE: 144 W)
- IP-camera's + intercom (V30-Security)   : 10 poorten (PoE: 112 W)
- Uplinks glasvezel (LACP naar CORE-01)   :  2 SFP+ poorten
- Ongebruikte poorten op V999-Parking     : 10 poorten (admin shutdown)

Bevinding voor uitbreiding (+4 AP's = 72 W, +4 camera's = 48 W):
- Nieuw totaal PoE-verbruik: 256 W + 120 W = 376 W -> OVERSCHRIJDT 370 W budget!
- Ontwerpbesluit: plaatsing extra 24-poorts PoE+ switch (SW-HAL-02) + uplink LACP.
```

## Veelvoorkomende fouten

- **Ongebruikte wandcontactdozen actief laten in het kantoor-VLAN**: een bezoeker of onbevoegde kan in een vergaderruimte direct een laptop aansluiten op het interne bedrijfsnetwerk.
- **Switchpoort-beschrijvingen niet in de switch zelf zetten**: wanneer de Excel of NetBox niet direct bij de hand is, bieden duidelijke `description`-regels op elke poort directe houvast.
- **Het PoE-budget vergeten mee te tellen**: een 48-poorts switch met PoE+ kan zelden alle 48 poorten tegelijk op vol vermogen voeden; bij een herstart vallen apparaten dan willekeurig uit.
- **Alleen documenteren bij oplevering en daarna niet meer bijwerken**: één verhuizing of snelle noodpatch zonder registratie maakt het overzicht onbetrouwbaar.

## Controle achteraf

- Controleer met `show interface description` en LLDP/CDP-uitvoer of de fysiek aangesloten apparaten exact overeenkomen met de portmapping.
- Verifieer dat alle ongebruikte poorten administratief zijn uitgeschakeld en in een niet-gerouteerd parkeer-VLAN staan.
- Controleer of het totale PoE-verbruik inclusief groeimarge onder 80 procent van het beschikbare switchbudget blijft.
- Bevestig dat een actuele uitdraai of QR-verwijzing naar de portmapping in de betreffende patchkast aanwezig is.
---
id: ontwerp-applicatielandschap-kaart-sjabloon
title: Applicatielandschapskaart en koppelvlakkenregister opstellen
category: ontwerp
subcategory: Architectuur
description: Praktisch sjabloon om alle bedrijfsapplicaties, hostingvormen, eigenaren en onderlinge datakoppelingen overzichtelijk in kaart te brengen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Documentatie, Governance]
tags: [applicatielandschap, koppelvlakken, integraties, cmdb, architectuur, saas, eigenaarschap, afhankelijkheden]
wp: [P2-K1-W1, P2-K1-W2]
related: [service-afhankelijkhedenkaart, ontwerp-patching-matrix-servergroepen-sjabloon, ontwerp-jaarlijks-it-architectuur-audit-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel MKB-organisaties en non-profits groeien SaaS-pakketten, lokale databases en maatwerkkoppelingen door elkaar heen. Bij een leverancierswissel, wachtwoordrotatie of serverstoring ontstaat vaak onverwachte uitval omdat niemand wist dat een HR-pakket via een nachtelijke SFTP-export het toegangsbeheer voedde. Een applicatielandschapskaart met koppelvlakkenregister maakt alle systemen, datastromen en eigenaren in één oogopslag transparant.

## Ontwerpprincipes en afwegingen

Splits het overzicht in twee gekoppelde onderdelen: het **applicatieregister** (wat draait waar en voor wie) en het **koppelvlakkenregister** (welke data stroomt hoe van systeem A naar systeem B). Houd het model pragmatisch: voor een organisatie tot 500 medewerkers is een helder gestructureerd register met kritikaliteitsniveau veel effectiever dan een overcomplex enterprise-architectuurmodel dat niemand onderhoudt.

| Classificatie | Beschrijving | Typische voorbeelden | Benodigde diepgang documentatie |
| --- | --- | --- | --- |
| Kernapplicatie (Tier 1) | Direct essentieel voor primair proces | ERP, ECD, financieel systeem, Identity Provider | Volledig: eigenaar, SLA, RTO/RPO, alle koppelingen |
| Ondersteunend (Tier 2) | Belangrijk maar korte uitval opvangbaar | HR-systeem, intranet, ticketsysteem, DMS | Standaard: eigenaar, hosting, hoofdkoppelingen |
| Randapplicatie (Tier 3) | Afdelingsgebonden of periodiek gebruikt | Enquêtetool, narrowcasting, zaalreservering | Basis: eigenaar, SaaS/lokaal, SSO-status |

## Aanpak en sjabloon

Inventariseer eerst alle applicaties door facturen, SSO-koppelingen (Entra ID / Okta), DNS-records en netwerkverkeer te combineren — zo ontdek je ook schaduw-IT. Wijs per applicatie zowel een **functioneel eigenaar** (business) als een **technisch beheerder** (IT) aan en leg vervolgens elke inkomende en uitgaande koppeling vast inclusief authenticatiemethode en verloopdatum van certificaten of API-sleutels.

```text safe
Sjabloon Applicatielandschap en Koppelvlakkenregister
=====================================================
1. APPLICATIEREGISTER
| App-ID | Naam          | Tier   | Hosting      | Functioneel eigenaar | Technisch beheer | SSO / MFA | Persoonsgegevens |
|--------|---------------|--------|--------------|----------------------|------------------|-----------|------------------|
| APP-01 | AFAS Profit   | Tier 1 | SaaS (NL)    | Hoofd HR & Finance   | Team Applicaties | SAML+MFA  | Ja (Hoog)        |
| APP-02 | Entra ID      | Tier 1 | SaaS (EU)    | IT-Manager           | Team Infra       | Primair   | Ja (Middel)      |
| APP-03 | ERP-Lokaal    | Tier 1 | On-prem VM   | Manager Logistiek    | Team Infra       | AD-Sync   | Ja (Laag)        |
| APP-04 | Klantportaal  | Tier 2 | Azure PaaS   | Team Marketing       | Externe Dev      | OIDC+MFA  | Ja (Middel)      |

2. KOPPELVLAKKENREGISTER (INTEGRATIES)
| Int-ID | Bron   | Doel   | Richting | Techniek       | Frequentie | Authenticatie     | Verloopdatum secret/cert |
|--------|--------|--------|----------|----------------|------------|-------------------|--------------------------|
| INT-01 | APP-01 | APP-02 | 1-weg    | REST API       | Elk uur    | OAuth2 ClientCred | 2027-03-15               |
| INT-02 | APP-03 | APP-01 | 1-weg    | SFTP (CSV)     | 02:00 dag  | SSH-sleutel (ed25)| 2027-06-01               |
| INT-03 | APP-04 | APP-03 | 2-weg    | REST API (TLS) | Realtime   | mTLS certificaat  | 2027-01-20               |
```

## Voorbeeld

Een Nederlandse stichting in de maatschappelijke opvang (180 medewerkers) wil haar verouderde lokale roostersysteem vervangen door een SaaS-oplossing. Dankzij het opgestelde applicatielandschap en koppelvlakkenregister blijkt vooraf dat niet alleen de salarisadministratie, maar ook het nachtelijke toegangspassensysteem afhankelijk is van een export uit het oude pakket.

```text output
Impactanalyse vervanging Roostersysteem (APP-07) op basis van koppelvlakkenregister:
- Gekoppelde systemen gevonden : 3 integraties
  1. INT-11: APP-07 -> APP-01 (Salarisverwerking, maandelijks XML) -> nieuwe API vereist
  2. INT-12: APP-07 -> APP-09 (Toegangspassen locaties, dagelijks CSV) -> risico gemist zonder register!
  3. INT-13: APP-02 -> APP-07 (SSO via SAML) -> nieuwe Enterprise App configureren

Besparing door tijdige ontdekking:
- Uitval toegangspassen voor nachtdiensten voorkomen.
- Leverancier toegangscontrole 6 weken voor livegang betrokken in migratieplan.
```

## Veelvoorkomende fouten

- **Alleen servers documenteren en SaaS-applicaties vergeten**: tegenwoordig draait een groot deel van de bedrijfskritische keten buiten het eigen datacenter.
- **Geen authenticatie- en verloopdatums van koppelingen vastleggen**: een verlopen API-token of mTLS-certificaat legt integraties onaangekondigd stil.
- **Alleen IT laten inventariseren**: afdelingen schaffen vaak zelfstandig SaaS-tools aan met creditcard of factuur; neem daarom altijd inkoop/financiën mee in de inventarisatie.
- **Het overzicht eenmalig als statisch plaatje tekenen**: een mooie tekening zonder achterliggende tabel veroudert binnen een halfjaar en wordt niet meer vertrouwd.

## Controle achteraf

- Controleer of elke Tier 1- en Tier 2-applicatie zowel een functioneel eigenaar als een technisch beheerder heeft.
- Verifieer dat alle koppelingen tussen systemen een gedocumenteerde richting, techniek en verloopdatum van sleutels of certificaten hebben.
- Controleer of de lijst met applicaties waarin persoonsgegevens staan overeenkomt met het AVG-verwerkingsregister van de organisatie.
- Plan een halfjaarlijkse review in om nieuwe SaaS-tools toe te voegen en uitgefaseerde koppelingen te verwijderen.
---
id: ontwerp-beveiligingsbaseline-checklist-nieuwe-server
title: Pre-production hardening- en opleverchecklist voor nieuwe servers
category: ontwerp
subcategory: Securityarchitectuur
description: Gestandaardiseerde pre-production hardening- en acceptatiechecklist om elke nieuwe Windows- of Linux-server veilig en beheerbaar op te leveren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Infrastructuur]
tags: [hardening, baseline, checklist, cis-benchmark, oplevering, windows-server, linux-server, pre-production]
wp: [P2-K2-W1, B1-K2-W1]
related: [operational-readiness-acceptatie, ontwerp-firewall-regelmatrix-sjabloon, ontwerpreview-checklist-it]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard geïnstalleerde Windows- of Linux-server is nog niet productierijp. Onnodige services, standaardwachtwoorden, ontbrekende logging of een vergeten back-upagent zorgen direct voor risico's zodra de server in gebruik wordt genomen. Met een vaste pre-production hardening- en opleverchecklist doorloopt elke nieuwe server aantoonbaar dezelfde beveiligings- en beheerbasis voordat deze live gaat.

## Ontwerpprincipes en afwegingen

Baseer je serverbaseline op erkende richtlijnen zoals CIS Benchmarks en NCSC-adviezen, maar maak een pragmatische vertaling naar je eigen beheeromgeving. Automatiseer zoveel mogelijk via Golden Images, Group Policy (GPO), Ansible of Terraform, zodat handmatige fouten verdwijnen. Hanteer een harde *go/no-go*-grens: een server zonder goedgekeurde checklist wordt niet vrijgegeven in de firewall of loadbalancer.

| Controledomein | Windows Server-focus | Linux Server-focus | Acceptatiecriterium |
| --- | --- | --- | --- |
| Identiteit & toegang | LAPS, geen lokale admins, AD-groepen | Geen root-SSH, SSH-keys, sudo-policy | Alleen bevoegde beheerders met herleidbaar account |
| Patching & software | Actueel patchniveau, minimale rollen | Unattended/geplande updates, minimale packages | 0 kritieke CVE's bij livegang |
| Netwerk & firewall | Host-firewall aan, SMBv1 uit, TLS 1.2+ | `ufw`/`nftables` actief, alleen benodigde poorten | Default deny inkomend op host- en netwerkniveau |
| Logging & detectie | EDR-agent, Windows Event Forwarding / SIEM | EDR/auditd, rsyslog naar centrale SIEM | Logs zichtbaar binnen 15 min in SIEM |
| Continuiteit & CMDB | Back-uppolicy, monitoring, CMDB-registratie | Back-uppolicy, monitoring, CMDB-registratie | Eerste back-up + restore-test geslaagd |

## Aanpak en sjabloon

Gebruik de checklist als verplichte bijlage bij elke serveraanvraag. Laat de uitvoerend beheerder de punten afvinken en een collega (vierogenprincipe) de uiteindelijke oplevering controleren voordat de server aan de applicatie-eigenaar wordt overgedragen.

```text safe
PRE-PRODUCTION HARDENING & OPLEVERCHECKLIST (SERVER)
====================================================
Hostnaam        : [Bijv. SRV-APP-04]        OS / Versie : [RHEL 9 / Win2022]
Omgeving        : [PRD / ACC / TST]         Eigenaar    : [Naam / Team]
Uitgevoerd door : [Naam + datum]            Gecontroleerd door (4-ogen): [Naam + datum]

1. BASIS & HARDENING
[ ] Laatste OS-beveiligingsupdates geïnstalleerd en herstart uitgevoerd
[ ] CIS-baseline / bedrijfs-GPO of Ansible hardening-rol toegepast
[ ] Onnodige services, pakketten en standaardaccounts verwijderd of uitgeschakeld
[ ] Diskencryptie actief (BitLocker / LUKS) en herstelsleutel veilig opgeslagen
[ ] Tijdssynchronisatie (NTP) gekoppeld aan interne tijdservers

2. TOEGANG & NETWERK
[ ] Lokale beheerdersrechten beperkt (LAPS voor Windows / SSH-key + sudo voor Linux)
[ ] Host-based firewall ingeschakeld met default-deny inkomend beleid
[ ] Alleen goedgekeurde poorten open conform firewall-regelmatrix (RFC gekoppeld)
[ ] Beheertoegang (RDP/SSH/WinRM) uitsluitend toegestaan vanaf Management-VLAN/Jumphost

3. BEVEILIGING, MONITORING & CONTINUITEIT
[ ] EDR / antimalware-agent geïnstalleerd en meldt 'Healthy' in managementconsole
[ ] OS- en securitylogs doorgestuurd naar centrale SIEM (getest met testevent)
[ ] Monitoring-agent actief (CPU, geheugen, schijf, kritieke services, certificaatverloop)
[ ] Toegevoegd aan back-upschema + eerste volledige back-up succesvol afgerond
[ ] Opgenomen in CMDB, patchring en documentatie (inclusief eigenaar)
```

## Voorbeeld

Een Nederlandse logistiek dienstverlener zet twee nieuwe Linux-servers (`SRV-WMS-API01` en `SRV-WMS-API02`) op voor een koppeling met vervoerders. Tijdens de vierogencontrole met de opleverchecklist blijkt dat op de tweede server `PasswordAuthentication` in SSH nog op `yes` stond en dat de server nog niet was toegevoegd aan de back-upgroep. Beide punten worden vóór livegang hersteld.

```text output
Opleverrapport SRV-WMS-API02 (Pre-production gate):
- OS & Patching       : OK (Ubuntu 24.04 LTS, 0 kritieke CVE's in vulnerability scan)
- SSH Hardening       : HERSTELD (PasswordAuthentication -> no, PermitRootLogin -> no)
- Host Firewall (ufw) : OK (alleen TCP/443 vanaf Reverse Proxy + TCP/22 vanaf Jumphost)
- EDR & SIEM Logging  : OK (test-login binnen 20 sec zichtbaar in centrale SIEM)
- Back-up & CMDB      : HERSTELD (toegevoegd aan dagelijkse back-upjob + Ring 2 patchgroep)
- Eindoordeel         : GOEDGEKEURD voor productie (vierogen-akkoord: Lead Security)
```

## Veelvoorkomende fouten

- **Tijdelijk de firewall of SELinux/AppArmor uitzetten voor troubleshooting en vergeten aan te zetten**: de server gaat onbeschermd in productie zonder dat iemand het merkt.
- **Een server pas na livegang opnemen in back-up en monitoring**: bij een storing in de eerste week blijkt er geen herstelpunt en geen alarmering te bestaan.
- **Handmatig installeren zonder vierogencontrole**: onder tijdsdruk van een project worden vaak de laatste twee beveiligingsstappen overgeslagen.
- **Alleen het besturingssysteem harden en de applicatielaag vergeten**: verouderde webservers, debug-endpoints of standaard database-accounts ondermijnen een goed beveiligd OS.

## Controle achteraf

- Draai een geautomatiseerde vulnerability- of compliance-scan (bijvoorbeeld OpenSCAP, Lynis of Defender/Qualys) voordat de server in productie komt.
- Controleer in de SIEM-, EDR- en back-upconsole zelf of de nieuwe host daadwerkelijk actief rapporteert.
- Archiveer de ingevulde en afgetekende checklist bij het wijzigingsverzoek (RFC) als bewijs voor interne of externe audits.
- Verifieer dat de nieuwe server direct is opgenomen in het reguliere patchschema en de kwartaalreview.
---
id: ontwerp-cloud-account-landing-checklist
title: Checklist voor het inrichten van een nieuw cloud-account of subscription
category: ontwerp
subcategory: Cloudontwerp
description: Praktische landing-checklist om elke nieuwe Azure-subscription, AWS-account of GCP-project veilig, beheersbaar en met kostenbewaking in te richten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Security]
tags: [cloud, landing-zone, azure-subscription, aws-account, gcp-project, guardrails, finops, governance]
wp: [P2-K1-W1, P2-K2-W1]
related: [azure-landingzone-ontwerp, operational-readiness-acceptatie, ontwerp-beveiligingsbaseline-checklist-nieuwe-server, ontwerpreview-checklist-it]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In publieke cloudomgevingen (Azure, AWS of GCP) is een nieuwe subscription, account of project binnen enkele minuten aangemaakt. Zonder verplichte basisinrichting (guardrails) ontstaan echter snel onbeveiligde publieke storage-buckets, ontbrekende auditlogging en onverwacht hoge cloudkosten. Deze landing-checklist borgt dat elk nieuw cloud-account vanaf dag één voldoet aan identity-, security-, netwerk- en FinOps-eisen.

## Ontwerpprincipes en afwegingen

Een cloud-account is geen losstaand eiland, maar een gecontroleerde eenheid binnen een overkoepelende *Landing Zone* (Azure Management Groups, AWS Organizations of GCP Folders). Scheid altijd ontwikkel-, test- en productieomgevingen in aparte accounts of subscriptions om de *blast radius* van fouten of incidenten te beperken. Richt de basis bij voorkeur geautomatiseerd in via Infrastructure as Code (Terraform of Bicep) via een *account vending*-proces.

| Pijler van cloud-landing | Azure-equivalent | AWS-equivalent | GCP-equivalent |
| --- | --- | --- | --- |
| Hiërarchie & beleid | Management Group + Azure Policy | OU + Service Control Policies (SCP) | Folder + Organization Policies |
| Identiteit & toegang | Entra ID + RBAC + PIM | IAM Identity Center + Permission Sets | Cloud Identity + IAM + PAM |
| Audit & beveiliging | Activity Log + Defender for Cloud | CloudTrail + GuardDuty + Security Hub | Cloud Audit Logs + Security Command Center |
| Kostenbeheer (FinOps) | Cost Management Budgets + Tags | AWS Budgets + Cost Allocation Tags | Cloud Billing Budgets + Labels |

## Aanpak en sjabloon

Doorloop de checklist bij elke aanvraag voor een nieuw cloud-account voordat ontwikkel- of projectteams toegang krijgen. Blokkeer in het bijzonder ongewenste regio's (buiten de EU/EER) en publieke opslagtoegang al op organisatieniveau via beleid.

```text safe
CLOUD ACCOUNT / SUBSCRIPTION LANDING-CHECKLIST
==============================================
Platform       : [Azure / AWS / GCP]
Accountnaam    : [Bijv. sub-erp-prd-weu-01]    Omgeving : [PRD / ACC / DEV]
Kostenplaats   : [KP-4020]                     Eigenaar : [Product Owner + Tech Lead]

1. GOVERNANCE, HIERARCHIE & REGIO'S
[ ] Geplaatst in juiste Management Group / OU / Folder (beleid overgeërfd)
[ ] Toegestane regio's afgedwongen op EU/EER (bijv. West Europe / eu-central-1)
[ ] Verplichte tags/labels afgedwongen: Owner, CostCenter, Environment, DataClass

2. IDENTITEIT & TOEGANGSBEHEER (IAM)
[ ] Root- of break-glass account beveiligd met hardware MFA en opgeslagen in kluis
[ ] Alle gebruikers- en beheertoegang gekoppeld aan centrale SSO (geen losse IAM-users)
[ ] Privileged access (Owner/Admin) via Just-in-Time / PIM met goedkeuring en tijdslimiet
[ ] Geen permanente access keys voor workloads (gebruik Managed Identity / OIDC / Workload Identity)

3. SECURITY, LOGGING & NETWERK
[ ] Auditlogging (Activity Log / CloudTrail / Audit Logs) centraal doorgestuurd naar SIEM/Log-account
[ ] Cloud Security Posture Management (Defender / Security Hub / SCC) geactiveerd
[ ] Publieke toegang op opslag (Blob / S3 / GCS) standaard geblokkeerd via policy
[ ] VNet / VPC IP-reeks toegewezen vanuit centraal IPAM (geen overlap met on-premises)
[ ] Uitgaand verkeer en DNS gekoppeld aan centrale Hub / Firewall (indien hybride)

4. FINOPS & CONTINUITEIT
[ ] Maandbudget ingesteld met alarmering op 50%, 80% en 100% naar eigenaar en FinOps
[ ] Anomaliedetectie voor onverwachte kostenpieken ingeschakeld
[ ] Back-up- en retentiebeleid vastgelegd voor stateful diensten (DB, storage)
```

## Voorbeeld

Een Nederlandse onderwijsuitgeverij richt een nieuw AWS-account (`aws-leerplatform-prd`) in voor een online toetsportaal. Door het account via de landing-checklist in te richten, wordt direct via een Service Control Policy (SCP) voorkomen dat ontwikkelaars per ongeluk resources in `us-east-1` aanmaken, wat anders tot een AVG-compliancerisico had geleid.

```text output
Vending-rapport nieuw AWS-account: aws-leerplatform-prd
- OU-plaatsing        : Workloads/Production (EU-only SCP actief: alleen eu-central-1 & eu-west-1)
- IAM & Toegang       : Gekoppeld aan Entra ID via IAM Identity Center; 0 lokale IAM-users
- Security & Logging  : CloudTrail naar centraal Log Archive account; S3 Block Public Access = ON
- Netwerk             : VPC 10.142.0.0/20 gekoppeld aan centrale Transit Gateway (IPAM-gevalideerd)
- FinOps              : Maandbudget EUR 4.500 met alerts op 50%/80%/100% + verplichte CostCenter-tag
- Resultaat           : Binnen 45 minuten aantoonbaar compliant opgeleverd aan ontwikkelteam.
```

## Veelvoorkomende fouten

- **Een losse creditcard-subscription aanmaken buiten de centrale organisatiehiërarchie**: dit creëert schaduw-cloud zonder logging, beleid of centraal toegangsbeheer.
- **Geen budgetalerts of anomaliedetectie instellen**: een verkeerd geconfigureerde autoscaler of gelekte sleutel kan binnen één weekend duizenden euro's kosten veroorzaken.
- **Overlappende IP-adressen (zoals standaard `10.0.0.0/16`) kiezen in elk nieuw account**: zodra later koppeling met het bedrijfsnetwerk of een hub nodig is, moet het hele netwerk opnieuw worden opgebouwd.
- **Permanente Owner- of AdministratorAccess-rechten toekennen aan ontwikkelaars**: bij diefstal van één sessietoken kan een aanvaller direct logging uitschakelen en back-ups verwijderen.

## Controle achteraf

- Controleer of de nieuw aangemaakte subscription/account zichtbaar is in het centrale security-dashboard en het maandelijkse FinOps-overzicht.
- Verifieer met een proefactie (bijvoorbeeld proberen een resource in een niet-EU regio aan te maken) dat de preventieve guardrails echt blokkeren.
- Controleer of de verplichte eigenaar- en kostenplaatstag op accountniveau aanwezig zijn.
- Bevestig dat het root- of break-glass-account getest en veilig vastgelegd is zonder dagelijks gebruik.
---
id: ontwerp-datalek-beoordelingsmatrix-sjabloon
title: Beslis- en beoordelingsmatrix voor datalekken opstellen
category: ontwerp
subcategory: Governance en advies
description: Gestructureerde beoordelingsmatrix om bij een beveiligingsincident snel te bepalen of sprake is van een AVG-datalek en of melding binnen 72 uur verplicht is.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Governance]
tags: [datalek, avg, gdpr, meldplicht, autoriteit-persoonsgegevens, privacy, incidentresponse, beoordelingsmatrix]
wp: [B1-K3-W1, P2-K2-W1]
related: [avg-gdpr-privacy-voor-it-beheer, ontwerp-calamiteitenkaart-contactlijst-sjabloon, disaster-recovery-plan-bcp-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een laptop wordt gestolen, een verkeerde bijlage wordt gemaild of een server wordt versleuteld door ransomware, start direct de AVG-klok: een ernstig datalek moet zonder onredelijke vertraging en uiterlijk binnen 72 uur worden gemeld bij de Autoriteit Persoonsgegevens (AP). Een vooraf vastgestelde beoordelingsmatrix helpt IT, security en de Functionaris Gegevensbescherming (FG) om onder tijdsdruk consistent, onderbouwd en aantoonbaar te beslissen.

## Ontwerpprincipes en afwegingen

Niet elk beveiligingsincident is een datalek, en niet elk datalek hoeft bij de AP of betrokkenen te worden gemeld. Onder de AVG draait de beoordeling om drie vragen: (1) zijn er **persoonsgegevens** betrokken bij een inbreuk op vertrouwelijkheid, integriteit of beschikbaarheid, (2) wat is het **risico voor rechten en vrijheden** van betrokkenen, en (3) zijn er **technische maatregelen** (zoals sterke encryptie) die de gegevens onbegrijpelijk maken voor onbevoegden?

| Risiconiveau | Kenmerken van het incident | Melding bij AP (<72 uur)? | Informeren betrokkenen? | Intern datalekregister? |
| --- | --- | --- | --- | --- |
| Geen datalek | Geen persoonsgegevens betrokken (bijv. publieke brochure) | Nee | Nee | Alleen incidentticket |
| Laag risico | Persoonsgegevens betrokken, maar risico onwaarschijnlijk (bijv. versleutelde laptop met sterke BitLocker-sleutel + back-up) | Nee (mits goed onderbouwd) | Nee | Ja (verplicht) |
| Midden risico | Gegevens ingezien of gelekt (NAW, e-mail, klantnummer) met mogelijk risico op phishing of misbruik | Ja, binnen 72 uur | Afweging door FG | Ja (verplicht) |
| Hoog risico | Bijzondere gegevens (gezondheid, BSN, financiële gegevens, inloggegevens) of grote groep betrokkenen | Ja, binnen 72 uur | Ja, onverwijld | Ja (verplicht) |

## Aanpak en sjabloon

Leg vast dat IT-beheerders elk vermoeden van een datalek binnen twee uur melden bij de Privacy Officer of FG, ook als nog niet alle feiten bekend zijn. Bij twijfel rond de 72-uursgrens kan een voorlopige melding bij de AP worden gedaan die later wordt aangevuld. Bewaar elke beoordeling (ook wanneer besloten wordt niet te melden) in het interne datalekregister.

```text safe
DATALEK BEOORDELINGSMATRIX & INTAKEFORMULIER
============================================
Incident-ID       : [INC-2026-XXXX]         Tijdstip ontdekking : [JJJJ-MM-DD HH:MM]
72-uurs deadline  : [JJJJ-MM-DD HH:MM]      Beoordelaar / FG    : [Naam]

1. FEITENBASIS (INGEVULD DOOR IT / SECURITY)
- Type inbreuk     : [ ] Vertrouwelijkheid (inzage/diefstal)  [ ] Integriteit  [ ] Beschikbaarheid
- Betrokken systeem: [Applicatie / laptop / mailbox / cloudopslag]
- Aantal betrokkenen (schatting): [Aantal + categorie: medewerkers / klanten / cliënten]
- Type gegevens    : [ ] NAW/contact  [ ] Financieel/IBAN  [ ] BSN  [ ] Gezondheid/Bijzonder  [ ] Credentials
- Technische bescherming op moment van incident:
  [ ] Volledige schijfencryptie (BitLocker/FileVault) + sleutel niet gecompromitteerd
  [ ] Back-up beschikbaar en geverifieerd (bij beschikbaarheidsincident)
  [ ] Forensisch bewijs dat data NIET is ingezien of geëxfiltreerd

2. RISICOSCORE & BESLUIT
- Kans op schade (identiteitsfraude, discriminatie, financiële schade): [Laag / Midden / Hoog]
- Ernst van mogelijke gevolgen voor betrokkenen                       : [Laag / Midden / Hoog]
- Besluit melding AP (<72u)  : [ ] Ja  [ ] Nee (voorlopige melding toegestaan)
- Besluit melding betrokkenen: [ ] Ja  [ ] Nee
- Onderbouwing besluit       : [Korte schriftelijke motivatie voor het datalekregister]
```

## Voorbeeld

Bij een Nederlandse arbodienst wordt op dinsdagochtend een zakelijke laptop uit de auto van een casemanager gestolen. IT controleert direct in Microsoft Intune de status van het apparaat en vult samen met de FG de beoordelingsmatrix in om binnen enkele uren een onderbouwd besluit te nemen.

```text output
Uitkomst beoordelingsmatrix (Incident INC-2026-0412 - Gestolen laptop):
- Tijdstip ontdekking  : Dinsdag 08:45 (72u-grens: vrijdag 08:45)
- Betrokken gegevens   : Lokale cache met verzuimdossiers (bijzondere persoonsgegevens!)
- Technische controle  : Intune bevestigt BitLocker XTS-AES-256 actief + TPM-PIN ingeschakeld;
                         remote wipe verstuurd; MFA-sessies ingetrokken; alle data staat in SaaS.
- Risicobeoordeling    : Vertrouwelijkheid beschermd door aantoonbare encryptie; geen verlies beschikbaarheid.
- Besluit FG           : Risico voor betrokkenen onwaarschijnlijk -> GEEN melding bij AP vereist.
- Verplichte actie     : Volledig vastgelegd in intern datalekregister inclusief Intune-encryptiebewijs.
```

## Veelvoorkomende fouten

- **Wachten met melden bij de FG tot het volledige forensische onderzoek klaar is**: de 72-uursklok loopt vanaf het moment van bewustwording binnen de organisatie, niet vanaf het einde van het onderzoek.
- **Alleen denken aan diefstal van gegevens en ransomware vergeten**: ook een langdurige verstoring van beschikbaarheid (bijvoorbeeld onbereikbare medische dossiers zonder snelle back-up) kan een meldplichtig datalek zijn.
- **Vergeten een niet-gemeld datalek in het interne register op te nemen**: de AVG verplicht organisaties om álle datalekken en de onderbouwing van het besluit te documenteren voor eventuele controle door de AP.
- **Aannemen dat een laptop versleuteld was zonder technisch bewijs**: zonder aantoonbare status uit MDM/Intune kan de organisatie niet bewijzen dat de gegevens onleesbaar waren.

## Controle achteraf

- Controleer of de 72-uursdeadline expliciet is berekend vanaf het eerste tijdstip van ontdekking.
- Verifieer dat technisch bewijs (zoals encryptiestatus, logregels of mailheaders) als bijlage is opgeslagen bij de beoordeling.
- Bevestig dat het incident is opgenomen in het interne datalekregister, ongeacht of er bij de AP is gemeld.
- Plan binnen twee weken een korte evaluatie om structurele oorzaken (zoals ontbrekende DLP-regels of MFA) weg te nemen.
---
id: ontwerp-wijzigingsplan-impact-terugval-sjabloon
title: Praktisch wijzigingsplan-sjabloon met impactanalyse en terugvalplan
category: ontwerp
subcategory: Beheerprocessen
description: Compleet sjabloon voor een technisch wijzigingsplan met impactanalyse, voorbereidingsstappen, verificatietests en een getest terugvalplan.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheer, Governance]
tags: [wijzigingsbeheer, rfc, wijzigingsplan, impactanalyse, rollback, terugvalplan, cab, onderhoud]
wp: [B1-K2-W2, P2-K1-W2]
related: [wijzigingsbeheer-rfc-sjabloon, rollback-plan-triggers-tijdsbox, onderhoudsvenster-patchplanning-sjabloon, ontwerp-patching-matrix-servergroepen-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een groot deel van de ongeplande IT-storingen ontstaat niet door cyberaanvallen of hardwaredefecten, maar door slecht voorbereide wijzigingen. Een praktisch wijzigingsplan dwingt de uitvoerder om vóór het onderhoudsvenster na te denken over afhankelijkheden, benodigde tijd, teststappen en het exacte moment waarop wordt teruggevallen naar de oude situatie als iets misloopt.

## Ontwerpprincipes en afwegingen

Stem de zwaarte van het wijzigingsplan af op het risico van de wijziging. Een standaardwijziging (zoals een gebruiker toevoegen) vraagt geen uitgebreid plan, maar een normale of risicovolle wijziging (zoals een firewall-upgrade, database-migratie of DNS-aanpassing) wel. Een goed terugvalplan bevat altijd een harde **go/no-go tijdgrens (point of no return)**, zodat beheerders niet doorwerken tot het onderhoudsvenster voorbij is zonder werkende uitweg.

| Wijzigingstype | Risiconiveau | Goedkeuring | Vereiste inhoud wijzigingsplan |
| --- | --- | --- | --- |
| Standaardwijziging | Laag (vooraf goedgekeurd) | Automatisch via werkinstructie | Korte checklist, geen CAB nodig |
| Normale wijziging | Midden | Change Manager / CAB | Impactanalyse, stappenplan, testplan, terugvalplan |
| Hoog-risico wijziging | Hoog (kerninfrastructuur) | CAB + Business Owner | Volledig plan + droogtest op acceptatie + standby-team |
| Noodwijziging | Kritiek (actieve storing/CVE) | Emergency CAB (ECAB) | Compact uitvoer- en terugvalplan, achteraf volledig documenteren |

## Aanpak en sjabloon

Stel het wijzigingsplan minimaal drie werkdagen voor de uitvoering op en laat het reviewen door een collega die de wijziging niet zelf heeft geschreven. Specificeer elke stap met een geschatte doorlooptijd en een duidelijke verantwoordelijke, zodat ook tijdens stressvolle momenten helder blijft wie wat doet.

```text safe
WIJZIGINGSPLAN (RFC-BIJLAGE)
============================
RFC-nummer      : [RFC-2026-XXXX]          Titel          : [Korte duidelijke omschrijving]
Uitvoerder      : [Naam]                   Reviewer (4-ogen): [Naam]
Venster         : [Datum + start- en eindtijd]
Go/No-Go tijd   : [Bijv. 21:30 — uiterste moment om terugval te starten]

1. DOEL & IMPACTANALYSE
- Waarom deze wijziging?      : [Oorzaak, beveiligingsrisico of bedrijfsbehoefte]
- Geraakte systemen/diensten  : [Lijst met servers, koppelingen en gebruikersgroepen]
- Verwachte downtime          : [Geen / max 15 minuten tussen 20:15 en 20:30]
- Communicatie vooraf         : [Wie wordt wanneer geïnformeerd (servicedesk, gebruikers, leverancier)]

2. VOORBEREIDING (VOOR START VENSTER)
[ ] Configuratie-export en geverifieerde back-up/snapshot aangemaakt
[ ] Benodigde firmware/installatiebestanden gedownload en hash gecontroleerd
[ ] Beheertoegang en eventuele out-of-band console (iLO/iDRAC/serial) getest

3. UITVOERSTAPPEN (MET TIJDINDICATIE)
- Stap 1 (20:00 - 10 min): Monitoring in onderhoudsmodus + actuele status vastleggen
- Stap 2 (20:10 - 20 min): Uitvoeren hoofdactie (bijv. upgrade passieve node eerst)
- Stap 3 (20:30 - 15 min): Failover testen en primaire node bijwerken

4. VERIFICATIE & ACCEPTATIETEST
[ ] Technisch: services draaien, geen kritieke fouten in eventlogs/syslog
[ ] Functioneel: kernproces getest met regulier gebruikersaccount (niet alleen admin)

5. TERUGVALPLAN (ROLLBACK)
- Trigger voor terugval : [Bijv. kernfunctie niet hersteld om 21:30 of kritieke databasemelding]
- Terugvalstappen       : [1. Verkeer terugzetten naar oude node; 2. Config-export terugplaatsen; 3. Herstart]
- Benodigde terugvaltijd: [Max 25 minuten -> gegarandeerd klaar vóór 22:00 einde venster]
```

## Voorbeeld

Een MKB-accountantskantoor (120 medewerkers) vervangt het SSL-certificaat en verhoogt het minimale TLS-niveau naar TLS 1.2/1.3 op de centrale Reverse Proxy voor het klantportaal. Met het wijzigingsplan wordt vooraf getest of de oudere boekhoudkoppeling nog werkt onder TLS 1.2 en staat een directe terugval via configuratie-snapshot klaar.

```text output
Uitvoering RFC-2026-0319 (TLS-hardening Reverse Proxy, dinsdag 19:00 - 20:30):
- 18:50 | Pre-check: configuratie-export gemaakt, nieuw certificaatketen gevalideerd
- 19:00 | Stap 1: Nieuwe TLS-policy actief gezet op proxy-node 2 (passief) -> lokaal getest OK
- 19:15 | Stap 2: Verkeer omgezet naar node 2 en node 1 bijgewerkt
- 19:30 | Verificatie:
          - Klantportaal login via browser: OK (TLS 1.3, A+ score)
          - Externe API-koppeling boekhoudpakket: OK (HTTP 200 over TLS 1.2)
- 19:45 | Monitoring uit onderhoudsmodus; geen foutmeldingen in proxy-logs
- 20:00 | Wijziging succesvol afgesloten, terugvalplan niet nodig geweest (Go/No-Go was 20:00)
```

## Veelvoorkomende fouten

- **Een terugvalplan opschrijven als "back-up terugzetten" zonder details**: tijdens een storing blijkt de back-up te groot, duurt de restore drie uur of is een databaseschema niet achterwaarts compatibel.
- **Geen harde Go/No-Go tijd afspreken**: beheerders blijven te lang doorzoeken naar een oplossing waardoor de wijziging uitloopt tot in de werktijd van gebruikers.
- **Alleen testen met een administratoraccount**: permissie- of certificaatproblemen voor gewone eindgebruikers blijven dan onopgemerkt tot de volgende ochtend.
- **Monitoring niet terugzetten uit onderhoudsmodus**: dagen na de wijziging wordt een echte storing gemist omdat de alerts nog op stil stonden.

## Controle achteraf

- Controleer of de wijziging binnen het afgesproken onderhoudsvenster is afgerond en of alle monitoring-alerts weer actief zijn.
- Verifieer dat relevante documentatie (zoals CMDB, firewallmatrix of netwerkdiagram) direct is bijgewerkt na de wijziging.
- Evalueer bij elke mislukte of vertraagde wijziging binnen een week waarom de afwijking ontstond en pas het standaardsjabloon aan.
- Sluit het RFC pas af nadat de functionele verificatie door of namens de applicatie-eigenaar is bevestigd.
---
id: ontwerp-jaarlijks-it-architectuur-audit-sjabloon
title: Jaarlijkse IT-architectuur- en gezondheidsreview uitvoeren met scorekaart
category: ontwerp
subcategory: Governance en advies
description: Gestructureerd sjabloon en scorekaart om jaarlijks de volwassenheid, risico's en technische schuld van de IT-architectuur objectief te toetsen.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Continuiteit]
tags: [architectuurreview, health-check, audit, scorekaart, technische-schuld, roadmap, volwassenheid, governance]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerpreview-checklist-it, ontwerp-applicatielandschap-kaart-sjabloon, operational-readiness-acceptatie, disaster-recovery-plan-bcp-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder periodieke toetsing sluipt technische schuld langzaam elke IT-omgeving binnen: end-of-life besturingssystemen blijven draaien, documentatie raakt verouderd, back-uptests verslappen en cloudkosten groeien ongemerkt. Een jaarlijkse IT-architectuur- en gezondheidsreview (health check) met een heldere scorekaart geeft zowel IT als directie objectief inzicht in de huidige staat, de grootste risico's en de investeringsprioriteiten voor het komende jaar.

## Ontwerpprincipes en afwegingen

Een effectieve architectuurreview beoordeelt niet alleen losse techniek, maar de samenhang over zes vaste domeinen: identiteit en beveiliging, infrastructuur en netwerk, continuïteit en herstel, applicatielandschap, beheer en documentatie, en kostenbeheersing. Gebruik een eenduidige vijfpuntsschaal (1 = ad hoc/kritiek risico tot 5 = geoptimaliseerd en continu getest) zodat voortgang over meerdere jaren vergelijkbaar blijft.

| Domein in health check | Kernvraag bij beoordeling | Typisch bewijsmateriaal |
| --- | --- | --- |
| 1. Identiteit & Security | Is MFA, segmentatie en patching op orde? | Patchrapport, Conditional Access, EDR-dekking |
| 2. Infrastructuur & Lifecycle | Draait alles op ondersteunde hardware en OS-versies? | Lifecycle-overzicht (EOS/EOL), capaciteitsgrafieken |
| 3. Continuiteit & Herstel | Zijn back-ups onveranderlijk en recent hersteld? | Restore-testrapporten, RTO/RPO-meting, BCP-oefening |
| 4. Applicaties & Koppelingen | Zijn alle systemen en integraties bekend en eigenaar-toegewezen? | Applicatielandschap, koppelvlakkenregister |
| 5. Beheer & Documentatie | Is de omgeving overdraagbaar en wijzigingsbeheer geborgd? | CMDB-kwaliteit, RFC-logs, actuele netwerkdiagrammen |
| 6. Cloud & FinOps | Zijn cloudkosten voorspelbaar en guardrails actief? | Maandelijkse spend-rapportage, policy compliance |

## Aanpak en sjabloon

Plan de gezondheidsreview bij voorkeur twee tot drie maanden vóór de jaarlijkse begrotingscyclus, zodat uitkomsten direct kunnen worden vertaald naar budget en projecten voor het volgende jaar. Verzamel eerst feitelijk bewijs (rapportages en steekproeven) in plaats van alleen meningen te inventariseren, en vat de top-5 risico's samen op één managementpagina.

```text safe
JAARLIJKSE IT-ARCHITECTUUR HEALTH CHECK (SCOREKAART)
====================================================
Organisatie : [Naam]                  Reviewjaar : [2026]
Uitgevoerd  : [IT-Architect + CISO]   Opdrachtgever: [IT-Manager / Directie]
Schaal      : 1=Kritiek | 2=Basis/Kwetsbaar | 3=Voldoende | 4=Beheerst | 5=Geoptimaliseerd

| Domein                      | Score (1-5) | Doelscore | Belangrijkste bevinding / risico                  |
|-----------------------------|-------------|-----------|---------------------------------------------------|
| 1. Identiteit & Security    | [ ] 3,5     | 4,0       | Legacy service-accounts zonder wachtwoordrotatie  |
| 2. Infrastructuur & EOL     | [ ] 2,5     | 4,0       | 2 fysieke hosts + 4 VM's bereiken EOL binnen 9 mnd|
| 3. Continuiteit & Herstel   | [ ] 3,0     | 4,0       | Immutable back-up actief; volledige DR-test mist  |
| 4. Applicaties & Koppelingen| [ ] 3,5     | 4,0       | 3 SaaS-tools zonder SSO; koppelvlakken 85% compleet|
| 5. Beheer & Documentatie    | [ ] 3,0     | 3,5       | Firewallmatrix actueel; portmapping 1 locatie oud |
| 6. Cloud & FinOps           | [ ] 2,5     | 3,5       | Geen budgetalerts op test-subscriptions           |

TOP-3 PRIORITEITEN VOOR JAARPLAN (KOMENDE 12 MAANDEN)
1. [Hoog] Vervanging EOL-virtualisatiehosts + OS-upgrade (Q1-Q2, geraamd budget: EUR XX.XXX)
2. [Hoog] Uitvoeren jaarlijkse DR-hersteltest op kritieke ERP-keten (Q2)
3. [Middel] Invoeren FinOps-budgetalerts en opruimen ongebruikte cloudresources (Q1)
```

## Voorbeeld

Een Nederlandse gemeentelijke uitvoeringsorganisatie (420 medewerkers) voert in oktober haar jaarlijkse architectuur-health-check uit ter voorbereiding op het ICT-jaarplan. Door feitelijke exportrapporten uit vCenter, Azure en de back-upomgeving naast elkaar te leggen, komt scherp naar voren dat de continuïteitsscore achterblijft door het ontbreken van een echte hersteltest.

```text output
Samenvatting IT Health Check 2026 - Uitvoeringsorganisatie Midden:
- Gemiddelde score 2025 -> 2026 : 2,8 -> 3,4 (verbetering door uitrol MFA en EDR)
- Laagst scorende domeinen      :
  1. Infrastructuur & Lifecycle (2,5): 6 Windows Server 2016 VM's naderen End-of-Support
  2. Continuiteit & Herstel (2,5)    : Back-ups slagen dagelijks, maar 14 maanden geen volledige restore-test
- Managementbesluit op basis van scorekaart:
  - EUR 45.000 vrijgemaakt in begroting 2027 voor migratie van de 6 legacy-servers.
  - Verplichte halfjaarlijkse restore-oefening opgenomen als KPI voor Team Infrastructuur.
```

## Veelvoorkomende fouten

- **De review baseren op gevoel in plaats van verifieerbaar bewijs**: teams overschatten vaak de eigen patch- of back-upstatus als er geen steekproef op echte rapportages wordt gedaan.
- **Een lang technisch rapport opleveren zonder bestuurlijke samenvatting**: directies haken af bij vijftig pagina's technisch jargon en keuren benodigde investeringen daardoor niet goed.
- **De health check te laat in het jaar uitvoeren**: als de resultaten pas in januari verschijnen, is het IT-budget voor het nieuwe jaar al vastgesteld en schuiven noodzakelijke verbeteringen een heel jaar op.
- **Geen eigenaar en deadline koppelen aan de actiepunten**: zonder concrete toewijzing staan het jaar erna exact dezelfde risico's opnieuw op de scorekaart.

## Controle achteraf

- Controleer of elke domeinscore onderbouwd is met minimaal één concreet bewijsstuk (export, rapportage of steekproef).
- Verifieer dat de top-5 bevindingen vertaald zijn naar concrete acties met eigenaar, streefkwartaal en budgetindicatie.
- Bespreek de managementsamenvatting formeel met zowel de IT-leiding als de directie of opdrachtgever.
- Plan direct een halfjaarlijkse tussentijdse voortgangscontrole in om de uitvoering van de prioriteiten te bewaken.
