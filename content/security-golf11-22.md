---
id: casus-notpetya-maersk
title: Casus NotPetya bij Maersk: wereldwijde uitval en herstel van Active Directory
category: security
subcategory: casussen
description: Lees hoe NotPetya in 2017 de systemen van Maersk platlegde en wat dat betekent voor je back-ups van Active Directory.
kind: concept
platform: Windows Server, Active Directory
difficulty: gemiddeld
tech: [Active Directory, Windows Server Backup, SMB]
tags: [notpetya, maersk, wiper, back-up, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op 27 juni 2017 verspreidde NotPetya zich vanuit Oekraïne over de wereld. Containerrederij Maersk was een van de zwaarst getroffen bedrijven. Deze casus laat zien waarom je herstel van Active Directory vooraf moet regelen.

## Wat er gebeurde

1. Aanvallers misbruikten het updatemechanisme van het Oekraïense boekhoudpakket M.E.Doc.
2. De malware verspreidde zich via SMBv1-kwetsbaarheden (MS17-010) en met buitgemaakte aanmeldgegevens via PsExec en WMIC. Ook gepatchte systemen konden zo geraakt worden.
3. Het leek ransomware, maar herstel na betaling was niet mogelijk: in de praktijk was het een wiper.

Bij Maersk vielen kantoren en terminals stil. Volgens gepubliceerde reconstructies waren vrijwel alle domeincontrollers gewist. Eén exemplaar in Ghana bleef gespaard doordat het door een stroomstoring offline was. Het bedrijf meldde dat in ongeveer tien dagen duizenden servers en tienduizenden pc's opnieuw zijn ingericht, en schatte de schade op 200 tot 300 miljoen dollar.

## Lessen

| Probleem | Maatregel |
|---|---|
| Alle domeincontrollers tegelijk online | Offline of onveranderbare system-state-back-up |
| Replicatie geldt niet als back-up | Aparte back-up per domein, met eigen toegangsrechten |
| Beheerwachtwoorden herbruikbaar | Gescheiden beheeraccounts, Windows LAPS, tiering |
| Vlak netwerk | Segmentatie en SMB tussen werkplekken blokkeren |

## Back-up en herstel regelen

Maak op een domeincontroller met de functie Windows Server Backup een system-state-back-up naar een apart volume.

```powershell
wbadmin start systemstatebackup -backuptarget:E:
wbadmin get versions -backuptarget:E:
```

Een volume dat gekoppeld blijft, kan ook gewist worden. Zorg daarom voor een kopie die offline of onveranderbaar is.

Oefen het forestherstel in een geïsoleerd lab volgens de handleiding van Microsoft. Leg vast welke domeincontroller je eerst herstelt, wie de DSRM-wachtwoorden kan opvragen, en hoe je FSMO-rollen en het krbtgt-wachtwoord afhandelt. Bewaar deze documentatie ook buiten het domein.

## Controle achteraf

1. Er is een recente system-state-back-up die offline of onveranderbaar bewaard wordt.
2. Het herstel is in een lab geoefend en de benodigde tijd is genoteerd.
3. SMBv1 staat uit: `Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol` geeft False.
4. Het herstelplan is bereikbaar als mail, fileshares en aanmelden niet werken.

---
id: casus-hof-van-twente-zwak-wachtwoord
title: Casus Hof van Twente: ransomware na een zwak wachtwoord
category: security
subcategory: casussen
description: Lees hoe de gemeente Hof van Twente in 2020 werd getroffen en welke basismaatregelen de aanval hadden kunnen stoppen.
kind: concept
platform: Windows Server
difficulty: beginner
tech: [RDP, Active Directory, Windows Firewall]
tags: [hof van twente, ransomware, rdp, wachtwoordbeleid, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begin december 2020 ontdekte de gemeente Hof van Twente dat een groot deel van haar servers was versleuteld en dat back-ups waren verwijderd. Deze casus laat zien hoe enkele basisfouten samen grote schade veroorzaakten.

## Wat er misging

Volgens het openbaar gemaakte onderzoek:

- Een beheerservice (RDP) was door een firewallwijziging vanaf internet bereikbaar.
- Een beheeraccount had een zeer voorspelbaar wachtwoord: Welkom2020.
- Aanvallers probeerden langdurig wachtwoorden en bleven daarna weken onopgemerkt.
- Meervoudige verificatie ontbrak, en segmentatie en monitoring waren onvoldoende.
- Ook de back-ups waren vanuit het netwerk te wissen.

De gemeente betaalde het losgeld niet en bouwde de omgeving opnieuw op, wat maanden duurde.

## Welke maatregel had geholpen

| Zwakke plek | Basismaatregel |
|---|---|
| RDP aan internet | Alleen via VPN of RD Gateway met MFA |
| Voorspelbaar wachtwoord | Lange wachtzinnen en een lijst met verboden woorden |
| Onbeperkt raden | Accountvergrendeling en alarm op mislukte aanmeldingen |
| Ongemerkte wijziging | Wijzigingsbeheer en periodieke controle van firewallregels |
| Wisbare back-ups | Offline of onveranderbare kopie |

## Zelf controleren

Kijk op de server of RDP luistert en wat het domeinbeleid is.

```powershell
Get-NetTCPConnection -LocalPort 3389 -State Listen
Get-ADDefaultDomainPasswordPolicy |
  Select-Object MinPasswordLength, LockoutThreshold, LockoutDuration
```

Zoek mislukte aanmeldingen (event 4625) in het beveiligingslogboek.

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625; StartTime=(Get-Date).AddDays(-1)} -ErrorAction SilentlyContinue |
  Measure-Object
```

Test daarna vanaf een extern netwerk, alleen op adressen van je eigen organisatie en met toestemming.

```powershell
Test-NetConnection -ComputerName <publiek-ip> -Port 3389
```

RDP kan ook op een andere poort zijn doorgestuurd. Controleer daarom ook de NAT-regels op de firewall zelf.

## Controle achteraf

1. Geen enkele NAT-regel stuurt verkeer van internet rechtstreeks naar RDP.
2. Alle externe toegang vraagt om MFA.
3. Accountvergrendeling staat aan en LockoutThreshold is niet 0.
4. Iemand ontvangt en beoordeelt de meldingen over mislukte aanmeldingen, ook buiten kantoortijd.

---
id: casus-equifax-ongepatchte-webapplicatie
title: Casus Equifax: datadiefstal via een ongepatchte webapplicatie
category: security
subcategory: casussen
description: Lees hoe een bekende kwetsbaarheid in Apache Struts bij Equifax leidde tot een datalek van ongeveer 147 miljoen personen.
kind: concept
platform: Linux, Java
difficulty: gemiddeld
tech: [Apache Struts, OpenSSL, CVE-2017-5638]
tags: [equifax, apache struts, patchmanagement, datalek, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Apache Struts | https://struts.apache.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In 2017 stalen aanvallers bij kredietbeoordelaar Equifax gegevens van ongeveer 147 miljoen mensen. De gebruikte fout was al bekend en er was een update. De casus gaat daarom vooral over inventarisatie, opvolging en detectie.

## Tijdlijn

| Moment | Gebeurtenis |
|---|---|
| Maart 2017 | CVE-2017-5638 in Apache Struts wordt bekend, met een update |
| Maart 2017 | Intern verzoek om te patchen; scans vinden het kwetsbare systeem niet |
| Mei 2017 | Aanvallers dringen binnen via een webportaal |
| Eind juli 2017 | Verdacht verkeer wordt opgemerkt |
| September 2017 | Het lek wordt openbaar |

De kwetsbaarheid zat in de verwerking van bestandsuploads: een kwaadaardige Content-Type-header kon leiden tot uitvoering van code op de server. De aanvallers plaatsten webshells, vonden onbeschermde aanmeldgegevens en bevroegen daarmee veel databases.

## Waarom het niet werd opgemerkt

Een apparaat dat versleuteld verkeer moest inspecteren had een verlopen certificaat, al vele maanden. Pas na vernieuwing zag men het afwijkende verkeer.

## Zelf controleren

Zoek Struts-bibliotheken. De versie staat meestal in de bestandsnaam.

```bash
sudo find / -name "struts2-core*.jar" 2>/dev/null
```

Een WAR-bestand dat niet is uitgepakt kun je zo nakijken:

```bash
unzip -l applicatie.war | grep -i struts2-core
```

Controleer de einddatum van certificaten op je diensten en inspectieapparaten.

```bash
openssl s_client -connect www.example.nl:443 -servername www.example.nl </dev/null 2>/dev/null |
  openssl x509 -noout -enddate
```

## Lessen

- Houd per applicatie bij welke componenten en versies erin zitten (SBOM).
- Een patchverzoek per mail is niet klaar: wijs een eigenaar aan en controleer de uitvoering.
- Vertrouw niet op één scan; vergelijk met je inventaris.
- Bewaar geen wachtwoorden onversleuteld op shares en beperk databaserechten per applicatie.
- Bewaak ook de beveiligingsmiddelen zelf.

## Controle achteraf

1. Elke gevonden Struts-versie is bijgewerkt naar een door het project ondersteunde release en de dienst is herstart.
2. Elk internetgericht systeem heeft een eigenaar en een patchtermijn.
3. Certificaten van inspectie- en monitoringsystemen worden automatisch bewaakt.
4. De webmap is gecontroleerd op onbekende scripts.

---
id: casus-target-inbraak-via-leverancier
title: Casus Target: inbraak via de toegang van een installatieleverancier
category: security
subcategory: casussen
description: Lees hoe aanvallers via gestolen leveranciersgegevens bij de kassasystemen van Target kwamen en wat segmentatie had kunnen beperken.
kind: concept
platform: Cisco IOS, Windows
difficulty: gemiddeld
tech: [Cisco ACL, VLAN, POS]
tags: [target, leveranciers, segmentatie, kassasystemen, casus]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: US Senate Commerce Committee | https://www.commerce.senate.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Eind 2013 werden bij de Amerikaanse winkelketen Target gegevens van ongeveer 40 miljoen betaalkaarten gestolen, naast persoonsgegevens van tientallen miljoenen klanten. De ingang was een leverancier van koel- en klimaatinstallaties.

## Verloop

1. De leverancier raakte via phishing besmet en aanmeldgegevens werden gestolen.
2. Die gegevens gaven toegang tot een leverancierssysteem van Target voor onder meer facturatie en projectbeheer.
3. Vanaf daar wisten de aanvallers verder het interne netwerk in te komen.
4. Zij plaatsten malware op kassa's die kaartgegevens uit het geheugen las.
5. De gegevens werden intern verzameld en daarna naar buiten gestuurd.

Detectiesoftware gaf meldingen, maar die leidden niet op tijd tot actie.

## Wat segmentatie had betekend

Een leveranciersportaal hoort geen route te hebben naar kassa's. Zet leverancierstoegang in een eigen zone en sta alleen het nodige toe. Voorbeeld op een layer-3-switch waar leveranciers in VLAN 50 alleen één portaal via HTTPS mogen bereiken.

```text
ip access-list extended LEVERANCIER-IN
 permit udp any eq bootpc any eq bootps
 permit tcp 10.50.0.0 0.0.0.255 host 10.20.0.10 eq 443
 deny ip any any log
!
interface Vlan50
 ip access-group LEVERANCIER-IN in
```

Heeft de client DNS nodig, voeg dan vóór de deny een regel toe voor alleen jouw DNS-server. Segmenteer de kassazone daarnaast zelf: beperk uitgaand verkeer tot de betaaldienst en updateservers.

## Overige maatregelen

- Persoonlijke leveranciersaccounts met MFA, alleen actief wanneer nodig.
- Toegang direct intrekken bij einde contract.
- Alleen toegestane programma's uitvoeren op kassa's.
- Afspraken over opvolging van alarmen, inclusief wie buiten kantoortijd beslist.

## Controle achteraf

Test vanuit VLAN 50.

```powershell
Test-NetConnection -ComputerName 10.20.0.10 -Port 443
Test-NetConnection -ComputerName 10.30.0.10 -Port 445
```

De eerste test moet slagen. Kies voor de tweede een host die vanuit een toegestaan netwerk wel op poort 445 antwoordt; vanuit VLAN 50 moet die test mislukken. Bekijk daarna de tellers met `show ip access-lists LEVERANCIER-IN` en controleer of de geweigerde pogingen in de logging verschijnen.

---
id: casus-kaseya-vsa-msp-aanval
title: Casus Kaseya VSA: ransomware via de beheertool van managed service providers
category: security
subcategory: casussen
description: Lees hoe aanvallers in 2021 via kwetsbare Kaseya VSA-servers ransomware bij klanten van MSP's uitrolden.
kind: concept
platform: Windows
difficulty: gemiddeld
tech: [Kaseya VSA, RMM, Microsoft Defender]
tags: [kaseya, msp, supply chain, ransomware, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: DIVD | https://www.divd.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheertool (RMM) mag op alle beheerde computers software installeren met hoge rechten. Wie die tool overneemt, bereikt in één keer alle klanten. Dat gebeurde op 2 juli 2021 met Kaseya VSA.

## Wat er gebeurde

- Aanvallers van de groep REvil misbruikten kwetsbaarheden in lokaal gehoste VSA-servers, vlak voor een Amerikaans feestweekend.
- Het Nederlandse DIVD had eerder kwetsbaarheden gemeld (waaronder CVE-2021-30116) en Kaseya werkte aan een oplossing.
- Via VSA werd een schijnbare update naar agents gestuurd die ransomware startte.
- Kaseya adviseerde VSA-servers direct uit te zetten en bracht later patches uit.

Volgens Kaseya waren minder dan zestig directe klanten geraakt en tot ongeveer 1.500 bedrijven daarachter. De Zweedse supermarktketen Coop moest honderden winkels sluiten omdat de kassa's niet werkten.

## Risico's in je eigen beheerketen

| Vraag | Gewenste situatie |
|---|---|
| Is de beheerconsole vanaf internet bereikbaar? | Alleen via VPN of beperkt tot vaste adressen |
| Hoe meld je aan? | Persoonlijke accounts met MFA |
| Kan de agent virusscanners uitschakelen of uitsluiten? | Geen brede uitsluitingen |
| Wie mag scripts naar alle klanten sturen? | Beperkte rollen en een tweede goedkeuring |
| Kun je de tool snel stoppen? | Vastgelegde procedure met contactpersonen |

## Uitsluitingen controleren

Brede uitsluitingen voor de map van een beheeragent helpen een aanvaller. Bekijk ze op een beheerde Windows-computer in een verhoogde PowerShell.

```powershell
Get-MpPreference |
  Select-Object DisableRealtimeMonitoring, ExclusionPath, ExclusionProcess
Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, IsTamperProtected
```

## Afspraken met de MSP

Leg vast binnen welke termijn de MSP kritieke patches op eigen systemen plaatst, hoe klanten worden gewaarschuwd, en dat back-ups van klanten niet met dezelfde accounts te wissen zijn als de beheeromgeving.

## Controle achteraf

1. De beheerserver is niet onbeperkt vanaf internet bereikbaar.
2. Alle beheerders gebruiken MFA en eigen accounts.
3. Onnodige uitsluitingen zijn verwijderd en tamperbescherming staat aan.
4. Het uitschakelen van de beheertool is als noodprocedure geoefend.

---
id: casus-citrix-adc-2020-nederland
title: Casus Citrix-kwetsbaarheid 2020: het advies om Citrix-servers uit te zetten
category: security
subcategory: casussen
description: Lees hoe Nederlandse organisaties begin 2020 omgingen met CVE-2019-19781 in Citrix ADC en Citrix Gateway.
kind: concept
platform: Citrix ADC, Citrix Gateway
difficulty: gemiddeld
tech: [Citrix ADC, CVE-2019-19781]
tags: [citrix, ncsc, remote access, mitigatie, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Deze casus gaat over een lastige afweging: beschikbaarheid van thuiswerken tegenover het risico op overname van de gateway.

## Verloop

| Moment | Gebeurtenis |
|---|---|
| December 2019 | Citrix maakt CVE-2019-19781 bekend met een tijdelijke mitigatie, nog zonder patch |
| Januari 2020 | Exploitcode verschijnt en misbruik neemt snel toe |
| Half januari 2020 | Mitigatie blijkt op bepaalde firmwareversies niet betrouwbaar; het NCSC adviseert te overwegen de servers uit te zetten |
| Tweede helft januari 2020 | Citrix levert gefaseerd definitieve updates |

De fout was een padtraversal waarmee een aanvaller zonder aanmelding code kon uitvoeren. Veel organisaties, waaronder ziekenhuizen en overheden, schakelden externe toegang uit of beperkten die.

## Belangrijkste les

Patchen sluit het gat, maar verwijdert geen achterdeur die al is geplaatst. Systemen die vóór de mitigatie bereikbaar waren, moesten ook op misbruik worden onderzocht.

## Sporen zoeken

Controleer eerst de versie in de ADC-CLI.

```text
show ns version
```

Zoek daarna in de shell naar verdachte verzoeken, onbekende bestanden en geplande taken van de gebruiker nobody.

```bash
grep -E "/vpns/|/\.\./" /var/log/httpaccess.log
zgrep -E "/vpns/|/\.\./" /var/log/httpaccess.log.*.gz
ls -la /netscaler/portal/templates/ /var/tmp/netscaler/portal/templates/
crontab -l -u nobody
```

Een treffer in het log is een aanleiding voor onderzoek, geen bewijs van een geslaagde aanval. Geen treffer kan ook betekenen dat het log al is overschreven.

## Voorbereiden op de volgende keer

- Weet wie mag besluiten om externe toegang uit te zetten.
- Regel een alternatief voor kritieke functies, zoals een tweede VPN-oplossing.
- Stuur logs van de gateway naar een centrale server.
- Test na een mitigatie of die echt werkt op jouw versie.
- Abonneer je op meldingen van de leverancier en het NCSC.

## Controle achteraf

1. De firmware is bijgewerkt naar een ondersteunde versie.
2. Het onderzoek op misbruik is vastgelegd; bij twijfel is het systeem opnieuw opgebouwd.
3. Wachtwoorden, certificaten en sleutels op het apparaat zijn zo nodig vervangen en sessies beëindigd.
4. Het besluit en de bereikbaarheid van alternatieven staan in het incidentplan.

---
id: casus-crowdstrike-storing-2024
title: Casus CrowdStrike-storing 2024: als een beveiligingsupdate systemen platlegt
category: security
subcategory: casussen
description: Lees wat er op 19 juli 2024 gebeurde met Windows-computers met CrowdStrike Falcon en welke lessen er zijn voor uitrol en herstel.
kind: concept
platform: Windows
difficulty: gemiddeld
tech: [CrowdStrike Falcon, BitLocker, WinRE]
tags: [crowdstrike, storing, uitrolringen, bitlocker, casus]
wp: [B1-K1-W3, P2-K2-W2]
status: general
source: CrowdStrike | https://www.crowdstrike.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit was geen aanval, maar een fout in een update. Toch was de impact vergelijkbaar met een groot beveiligingsincident: luchthavens, ziekenhuizen en bedrijven lagen stil.

## Wat er gebeurde

- Op 19 juli 2024 verspreidde CrowdStrike een inhoudsupdate (channel file 291) voor de Falcon-sensor op Windows.
- De sensor, met een driver in de kernel, las buiten het geheugen en Windows crashte met een blauw scherm, vaak herhaaldelijk.
- De update werd na ruim een uur teruggetrokken, maar vastgelopen computers konden die correctie niet altijd ophalen.
- Microsoft schatte dat ongeveer 8,5 miljoen apparaten geraakt waren. macOS en Linux vielen buiten deze storing.

Herstel vroeg vaak handwerk via Veilige modus of de Windows Recovery Environment. Met BitLocker was daarbij de herstelsleutel nodig.

## Lessen

| Onderwerp | Maatregel |
|---|---|
| Uitrol | Ringen: eerst testgroep, dan een deel, dan de rest |
| Zeggenschap | Weet welke updates jij kunt vertragen en welke de leverancier direct pusht |
| Herstelsleutels | Centraal bewaard en bereikbaar als werkplekken uitvallen |
| Toegang | Out-of-band beheer voor servers, console-toegang tot VM's |
| Volgorde | Eerst domeincontrollers en sleutelopslag, daarna afhankelijke diensten |

## Herstelsleutels controleren

Controleer op een computer of er een herstelwachtwoord is ingesteld.

```powershell
(Get-BitLockerVolume -MountPoint C:).KeyProtector |
  Select-Object KeyProtectorType, KeyProtectorId
```

Bewaar je sleutels in Active Directory, controleer dan of ze er echt staan. Hiervoor zijn leesrechten op deze objecten nodig.

```powershell
$pc = Get-ADComputer -Identity PC001
Get-ADObject -SearchBase $pc.DistinguishedName -Filter 'objectClass -eq "msFVE-RecoveryInformation"'
```

Test ook of de helpdesk de sleutel kan opzoeken als de eigen werkplek of het ticketsysteem niet werkt. Beveilig die noodtoegang en log het gebruik.

## Controle achteraf

1. Elke beheerde laptop en server met BitLocker heeft een sleutel in een centrale opslag.
2. Updatebeleid voor endpointsoftware kent ringen, voor zover het product dat ondersteunt.
3. Er is een herstelinstructie die ook op papier of offline beschikbaar is.
4. Een oefening toont hoeveel computers het team per uur handmatig kan herstellen.

---
id: casus-xz-utils-backdoor
title: Casus XZ Utils: een achterdeur in een open-sourcebibliotheek
category: security
subcategory: casussen
description: Lees hoe in 2024 een achterdeur in XZ Utils werd geplaatst, ontdekt en gecontroleerd.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [XZ Utils, liblzma, OpenSSH, CVE-2024-3094]
tags: [xz, backdoor, supply chain, open source, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Tukaani XZ Utils | https://tukaani.org/xz/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

XZ Utils levert compressie die op bijna elke Linux-computer aanwezig is. Deze casus laat zien dat een aanval op de toeleveringsketen ook via vertrouwen in mensen kan lopen.

## Hoe het vertrouwen werd opgebouwd

- Een account met de naam Jia Tan leverde vanaf 2021 gewone, nuttige bijdragen.
- Andere, vermoedelijk verbonden accounts zetten druk op de overbelaste beheerder om hulp te aanvaarden.
- Jia Tan werd mede-beheerder en kon zelf releases uitbrengen.
- In versies 5.6.0 en 5.6.1 zat verborgen code. Delen stonden vermomd als testbestanden en de activering zat in de uitgegeven broncodearchieven.

Op sommige distributies laadt de SSH-server liblzma indirect via systemd-ondersteuning. De achterdeur kon daardoor op getroffen x86-64-systemen ongeoorloofde toegang via SSH geven.

## De ontdekking

Ontwikkelaar Andres Freund zag eind maart 2024 dat SSH-aanmeldingen op een testsysteem opvallend veel processortijd kostten en dat er geheugenfouten werden gemeld. Zijn onderzoek leidde naar liblzma. Vooral test- en ontwikkelversies van distributies hadden de besmette versies al binnen.

## Zelf controleren

```bash
xz --version
dpkg -l liblzma5
rpm -q xz-libs
ldd /usr/sbin/sshd | grep liblzma
```

Gebruik `dpkg` op Debian-achtige en `rpm` op Fedora-achtige systemen. Een koppeling met liblzma is op zichzelf normaal; de versie en herkomst van het pakket tellen. Volg het advies van je distributie, ook voor versienummers die door een terugdraaiing afwijkend ogen.

Bij een kwetsbaar systeem: werk het pakket bij of zet het terug volgens de distributie, herstart, en onderzoek of een bereikbare SSH-server mogelijk is misbruikt. Bij twijfel bouw je opnieuw op.

## Lessen

- Weet welke versies draaien en waar pakketten vandaan komen.
- Laat nieuwe versies eerst in test landen.
- Vergelijk release-archieven met de broncode waar dat kan.
- Stel SSH niet breder bloot dan nodig.
- Steun kritieke projecten die op een enkele vrijwilliger leunen.

## Controle achteraf

1. Geen systeem heeft de besmette pakketversie van 5.6.0 of 5.6.1.
2. De controle is ook uitgevoerd op containerimages en testmachines.
3. SSH is alleen bereikbaar vanaf beheernetwerken of via VPN.
4. De bevindingen staan in het kwetsbaarhedenregister.

---
id: iso27001-certificeringstraject
title: Het ISO 27001-certificeringstraject: van gap-analyse tot certificaat
category: security
subcategory: governance
description: Overzicht van de stappen, audits en planning om een managementsysteem voor informatiebeveiliging (ISMS) te laten certificeren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 27001, ISMS]
tags: [iso 27001, certificering, gap-analyse, audit, isms]
wp: [P2-K2-W1]
status: general
source: ISO | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ISO/IEC 27001-certificaat toont aan dat een organisatie informatiebeveiliging systematisch bestuurt. Het zegt niet dat er nooit incidenten zijn. De actuele versie is ISO/IEC 27001:2022, met eisen in hoofdstuk 4 tot en met 10 en 93 maatregelen in bijlage A, verdeeld over organisatie, mensen, fysiek en technologie.

## Stappen

1. **Draagvlak en scope.** De directie wijst een eigenaar aan en bepaalt welke diensten, locaties en processen onder het ISMS vallen.
2. **Gap-analyse.** Vergelijk de huidige situatie met elke eis en maatregel.
3. **Risicobeoordeling en behandelplan.** Bepaal risico's, eigenaren en maatregelen.
4. **Verklaring van toepasselijkheid.** Leg per maatregel vast of die geldt en waarom.
5. **Invoeren.** Beleid, procedures, technische maatregelen en bewustwording.
6. **Draaien en bewijs verzamelen.** Tickets, logreviews, hersteltesten en toegangscontroles.
7. **Interne audit en directiebeoordeling.** Beide zijn nodig vóór de certificeringsaudit.
8. **Certificeringsaudit** door een geaccrediteerde instelling. In Nederland let je op accreditatie door de Raad voor Accreditatie of een gelijkwaardige instantie.

## De audits

| Audit | Wat wordt bekeken |
|---|---|
| Fase 1 | Documentatie, scope en gereedheid |
| Fase 2 | Werkt het ISMS in de praktijk? Interviews en steekproeven |
| Controle-audit | Jaarlijks, een deel van het systeem |
| Hercertificering | Volledige beoordeling vóór het einde van de cyclus van drie jaar |

Grote afwijkingen moeten aantoonbaar zijn aangepakt voordat het certificaat wordt verleend. Voor kleine afwijkingen volstaat meestal een goedgekeurd verbeterplan.

## Planning

Reken als ruwe indicatie op zes tot achttien maanden, afhankelijk van omvang en uitgangssituatie. Voorbeeld voor een kleine organisatie:

| Maand | Activiteit |
|---|---|
| 1-2 | Scope en gap-analyse |
| 2-4 | Risico's en verklaring van toepasselijkheid |
| 3-8 | Invoeren en bewijs opbouwen |
| 8-9 | Interne audit en directiebeoordeling |
| 10-12 | Fase 1, herstelpunten en fase 2 |

## Rol van de IT-beheerder

Lever aantoonbaar bewijs: wie heeft rechten, wanneer zijn patches geplaatst, wanneer is een herstel getest. Een procedure zonder uitvoeringsbewijs overtuigt een auditor niet.

## Controle achteraf

1. Het certificaat vermeldt de juiste organisatie en scope.
2. Bevindingen hebben een eigenaar, termijn en controle op effect.
3. De data van controle-audits en hercertificering staan in de jaarplanning.
4. Risico's worden opnieuw beoordeeld bij grote wijzigingen.

---
id: invoervalidatie-allowlist-serverzijde
title: Invoervalidatie in applicaties: allowlists, canonicalisatie en controle aan de serverkant
category: security
subcategory: webapplicatiebeveiliging
description: Algemene principes om invoer te controleren voordat een applicatie ermee werkt, met voorbeelden in Python.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, HTTP, OWASP]
tags: [invoervalidatie, allowlist, canonicalisatie, serverzijde, webbeveiliging]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alles wat van buiten komt is onbetrouwbaar: formulieren, URL's, headers, cookies, bestanden en antwoorden van andere systemen. Validatie zorgt dat de applicatie alleen werkt met gegevens die aan de verwachting voldoen.

## Principes

| Principe | Uitleg |
|---|---|
| Serverzijde | Controle in de browser is alleen gemak en is te omzeilen |
| Allowlist | Beschrijf wat mag; een lijst met verboden tekens is zelden volledig |
| Eerst canonicaliseren | Zet invoer in één vaste vorm en controleer daarna die vorm |
| Weigeren | Wijs foute invoer af in plaats van stilletjes te repareren |
| Grenzen | Controleer type, lengte, bereik, aantal elementen en onbekende velden |
| Bedrijfsregels | Een geldig getal kan nog steeds niet toegestaan zijn |

Validatie vervangt geen geparametriseerde queries of uitvoer-encoding. Een naam met een apostrof is geldig en moet toch veilig worden verwerkt.

## Voorbeeld: tekstveld

```python
import re
import unicodedata

PATROON = re.compile(r"[a-z0-9_-]{3,32}")

def controleer_gebruikersnaam(ruw):
    if not isinstance(ruw, str) or len(ruw) > 64:
        raise ValueError("ongeldige invoer")
    waarde = unicodedata.normalize("NFKC", ruw)
    if not PATROON.fullmatch(waarde):
        raise ValueError("ongeldige gebruikersnaam")
    return waarde
```

Werk na de controle alleen met de teruggegeven waarde. Gebruik `fullmatch`, zodat de hele tekst moet passen. Vermijd patronen met geneste herhalingen; die kunnen de server lang bezig houden.

## Voorbeeld: bestandsnaam

Los het pad eerst volledig op en controleer dan of het binnen de toegestane map ligt. Dit werkt vanaf Python 3.9.

```python
from pathlib import Path

BASIS = Path("/srv/app/uploads").resolve()

def veilig_pad(naam):
    pad = (BASIS / naam).resolve()
    if pad == BASIS or not pad.is_relative_to(BASIS):
        raise ValueError("pad niet toegestaan")
    return pad
```

Decodeer URL-codering niet een tweede keer na de controle.

## Testen

Stuur in een testomgeving ongeldige waarden rechtstreeks naar de API, buiten het formulier om.

```bash
curl -i -X POST https://test.example.nl/api/bestellingen \
  -H "Content-Type: application/json" \
  -d '{"aantal": -1}'
```

Verwacht een foutstatus in de 400-reeks, zonder stacktrace.

## Controle achteraf

1. Elk invoerpunt heeft een serverzijdige controle met type en grenzen.
2. Te lange, lege en onverwachte waarden worden geweigerd en zijn getest.
3. Afwijzingen worden gelogd zonder wachtwoorden of andere gevoelige gegevens.
4. Er is niets opgeslagen of uitgevoerd van een geweigerd verzoek.
