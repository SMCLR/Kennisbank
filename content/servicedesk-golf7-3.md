---
id: servicedesk-printer-toner-papierstoring-onderhoudsmelding
title: Printerstoring oplossen bij toner-, papier- en onderhoudsmeldingen
category: servicedesk
subcategory: Hardware en randapparatuur
description: Diagnosepad voor het veilig oplossen en escaleren van papierstoringen, lege toners en onderhoudsmeldingen op zakelijke netwerkprinters.
kind: troubleshooting
platform: Windows 10/11 / Mobiel
difficulty: beginner
tech: [Servicedesk, Hardware, Printen, Windows]
tags: [printer, papierstoring, paper jam, toner, onderhoudskit, maintenance kit, fuser, netwerkprinter, spooler, storingscode, mfp]
wp: [B1-K1-W1, B1-K1-W2]
related: [printerproblemen-diagnosepad, oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-laptop-oververhitting-ventilator-geluid-diagnose]
status: practice
errorcodes: []
source: Microsoft Support en hardware-servicedeskrichtlijnen | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een hardware- of verbruiksmelding op een zakelijke netwerkprinter of MFP snel beoordelen, veilig verhelpen op de eerste lijn waar mogelijk en correct escaleren naar de leverancier bij slijtageonderdelen of terugkerende foutcodes.

## Diagnosestappen

1. **Melding op het display en in de webinterface vaststellen.** Vraag de gebruiker om de exacte melding of foutcode op het printerpaneel en het activanummer of de locatie. Controleer bij een netwerkprinter ook de statuspagina via het IP-adres of de printserver.
   - **Beslismoment:** Is de printer volledig offline en reageert het display niet? Controleer eerst voeding, netwerkkabel en wandcontactdoos voordat je verder gaat.
2. **Storingstype indelen op basis van de melding.** Bepaal of het gaat om een papierstoring, lege verbruiksartikelen of een onderhoudsmelding voor interne onderdelen.

| Meldingstype | Herkenbare signalen | Eerstelijns actie | Escaleren naar leverancier of tweedelijn |
| --- | --- | --- | --- |
| Papierstoring | Code met lade- of klepnummer, vastgelopen vel | Klep openen, papier recht in looprichting verwijderen | Bij scheurende vellen bij fuser of herhaalde storing binnen 1 dag |
| Toner of afvaltoner | Toner bijna leeg, cartridge vervangen, waste toner full | Juiste originele cartridge of afvaltonerbak plaatsen | Als nieuwe toner niet wordt herkend of lekt |
| Onderhoudsmelding | Maintenance kit, drum, transfer belt of fuser error | Tellerstand en foutcode noteren, ticket aanmaken | Altijd bij fuserfout, onderhoudskit of hardwarecode |
| Papierlade-instelling | Load Plain A4, formaatconflict in lade | Papierformaat op ladegeleiders en display gelijkzetten | Alleen bij defecte ladesensor |

3. **Papierstoring veilig verhelpen.** Laat bij meldingen rond de fuser de printer enkele minuten afkoelen wegens brandgevaar. Open alleen de kleppen die op het display worden aangegeven en trek het papier rustig met twee handen in de normale papierdoorvoerrichting eruit.
   - **Beslismoment:** Blijft er een papiersnipper achter of keert de fout direct terug? Gebruik nooit schroevendraaiers of scherpe voorwerpen bij de rollen; schakel de printer uit en escaleer naar de printerleverancier.
4. **Toner, papierlades en sensoren controleren.** Controleer of het juiste papierformaat en papiertype (bijvoorbeeld A4 normaal) overeenkomen tussen de fysieke lade, het printerdisplay en de afdrukinstelling op de werkplek. Vervang bij een lege cartridge alleen door het exacte modelnummer uit het voorraadbeheer.
5. **Wachtrij en printerstatus vanaf een Windows-werkplek of printserver controleren.** Gebruik een alleen-lezen PowerShell-commando om vastgelopen afdruktaken en statusinformatie zichtbaar te maken.

```powershell safe
Get-Printer | Where-Object { $_.PrinterStatus -ne 'Normal' } | Select-Object Name, ComputerName, PortName, PrinterStatus, JobCount
Get-PrintJob -PrinterName "PRN-Verdieping2-MFP" | Select-Object ID, UserName, DocumentName, JobStatus, SubmittedTime
```

6. **Onderhoudsmeldingen documenteren voor leverancier.** Noteer serienummer, activanummer, tellerstand (totaal aantal afdrukken), exacte foutcode en eventuele al vervangen toners in het servicedeskticket voordat je een monteur aanvraagt.

## Voorbeeld

Uitvoer van de statuscontrole op een printserver bij een vastgelopen lade op de tweede verdieping:

```text output
Name                : PRN-Verdieping2-MFP
ComputerName        : SRV-PRINT01
PortName            : 10.20.30.45
PrinterStatus       : PaperJam
JobCount            : 4

ID UserName DocumentName                JobStatus SubmittedTime
-- -------- ------------                --------- -------------
84 m.jansen Kwartaalrapport_2026.pdf    Printing  06-12-2026 09:14:22
85 s.bakker Factuuroverzicht.xlsx       Spooling  06-12-2026 09:16:05
```

De fout zit in de fysieke printer (`PaperJam`) en niet in de Windows-driver. Nadat het vastgelopen vel uit lade 2 is verwijderd en de klep goed is gesloten, hervat taak 84 automatisch.

## Veelvoorkomende fouten

- Papier hard uit de printer trekken tegen de looprichting in, waardoor snippers op een sensor achterblijven.
- Een defecte of bijna versleten fuser herhaaldelijk resetten door de stroom eraf te halen zonder de leverancier in te schakelen.
- Verkeerde tonercartridge plaatsen of de beschermstrip van een nieuwe toner vergeten te verwijderen.
- Vergeten de wachtrij te controleren nadat een storing is verholpen, waardoor een beschadigde eerste printtaak opnieuw vastloopt.

## Controle achteraf

- Druk een configuratie- of testpagina af vanaf het printerpaneel en vervolgens een enkelzijdige en dubbelzijdige pagina vanaf een werkplek.
- Controleer of de status in `Get-Printer` weer op `Normal` staat en geen oude taken meer blokkeren.
- Werk de toner- of voorraadregistratie bij en sluit of escaleer het ticket met serienummer, tellerstand en uitgevoerde handelingen.

---
id: servicedesk-telefoon-dual-sim-esim-zakelijk-activeren
title: Zakelijke eSIM en dual-SIM activeren en controleren op smartphone
category: servicedesk
subcategory: Werkplekondersteuning
description: Stap-voor-stap procedure voor het activeren, configureren en controleren van een zakelijke eSIM naast een prive-simkaart op iOS en Android.
kind: procedure
platform: Windows 10/11 / Mobiel
difficulty: beginner
tech: [Servicedesk, Mobiel, eSIM, MDM]
tags: [esim, dual-sim, smartphone, zakelijke telefoon, qr-code, mobiele data, ios, android, simkaart, mdm, telecom]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-geblokkeerd-bestand-office-beveiligingswaarschuwing, servicedesk-externe-harde-schijf-niet-herkend-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en hardware-servicedeskrichtlijnen | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een zakelijke eSIM foutloos activeren op een geschikte smartphone en de dual-SIM-instellingen voor spraak, sms en mobiele data zo inrichten dat werk- en priveverkeer helder gescheiden blijven.

## Diagnosestappen

1. **Geschiktheid en voorwaarden controleren.** Verifieer voordat je een QR-code uitgeeft of het toestel eSIM ondersteunt, simlockvrij is en verbonden is met een stabiel wifi-netwerk. Controleer ook of het toestel voldoet aan het BYOD- of MDM-beleid van de organisatie.
   - **Beslismoment:** Ontbreekt de optie voor eSIM in het instellingenmenu of is het toestel via een buitenlandse provider vergrendeld? Dan kan de eSIM niet worden geactiveerd en moet eerst een geschikt toestel of fysieke simkaart worden aangevraagd.
2. **Identiteit en opdracht verifiëren.** Controleer in het servicedesksysteem of de aanvraag voor het zakelijke nummer is goedgekeurd en of de gebruiker de juiste ontvanger is. Verstuur activeringsgegevens alleen via het afgesproken veilige kanaal.
3. **eSIM toevoegen via QR-code of provider-app.** Laat de gebruiker op iOS naar Instellingen, Mobiel netwerk en eSIM toevoegen gaan, of op Android naar Instellingen, Verbindingen of Netwerk en internet, SIM-beheer en eSIM toevoegen. Scan de eenmalige QR-code vanaf een tweede scherm of geprinte brief.
   - **Beslismoment:** Verschijnt een melding dat de code al gebruikt of ongeldig is? Een eSIM-QR-code is meestal eenmalig geldig. Vraag bij de telecombeheerder of provider een nieuw eSIM-profiel aan in plaats van opnieuw te scannen.
4. **Dual-SIM-labels en standaardlijnen instellen.** Geef beide lijnen een duidelijke naam, zoals `Zakelijk` en `Prive`, en stem met de gebruiker af welke lijn standaard wordt gebruikt.

| Instelling | Aanbevolen zakelijke keuze | Aandachtspunt |
| --- | --- | --- |
| Lijnlabel | `Zakelijk` en `Prive` | Voorkomt bellen met het verkeerde nummer |
| Standaard spraaklijn | Afhankelijk van primair gebruik | Per contactpersoon aanpasbaar |
| Mobiele data | Zakelijke bundel of gewenste hoofdlijn | Controleer automatische dataverwisseling bij roaming |
| Dataroaming | Alleen aan volgens reisbeleid | Voorkom onverwachte kosten buiten EU |
| Werkprofiel of MDM | Actief op zakelijke apps | Gescheiden zakelijke e-mail, Teams en MFA |

5. **Netwerkregistratie en oproepen testen.** Schakel wifi tijdelijk uit om 4G of 5G op de zakelijke lijn te testen. Laat een inkomend en uitgaand testgesprek voeren en stuur een testsms naar het zakelijke nummer om te controleren of de juiste afzender verschijnt.
6. **Ticketnotitie vastleggen zonder gevoelige gegevens.** Sla nooit de volledige QR-code, PUK-code of activatiecode op in vrije ticketvelden. Gebruik een vaste overdrachts- of afsluitnotitie.

```text safe
Ticketnotitie eSIM-activatie:
- Gebruiker: J. de Vries (identiteit geverifieerd)
- Toesteltype: iPhone 15 / iOS bijgewerkt
- Status eSIM: Geactiveerd onder label Zakelijk (ICCID eindigend op 4821)
- Dual-SIM configuratie: Spraak op aanvraag per contact, Mobiele data op Zakelijk
- Test uitgevoerd: 5G-data zonder wifi OK, bellen in/uit OK, sms ontvangen OK
- Gevoelige gegevens: QR-code niet opgeslagen in ticket
```

## Voorbeeld

Verwachte controle-uitkomst tijdens telefonische begeleiding van een medewerker met dual-SIM:

```text output
Stap 1 - Wifi verbonden en eSIM-ondersteuning bevestigd: OK
Stap 2 - Zakelijk profiel gedownload na scannen QR-code: OK
Stap 3 - Netwerkweergave bovenin scherm: twee signaalbalken actief
Stap 4 - Test zonder wifi op zakelijke dataverbinding: intranetpagina geladen
Stap 5 - Testgesprek naar servicedesk vanaf lijn Zakelijk: zakelijk nummer zichtbaar
```

## Veelvoorkomende fouten

- De QR-code openen op dezelfde telefoon waarmee gescand moet worden, terwijl het toestel geen import vanuit galerij ondersteunt.
- Een eSIM tijdens probleemoplossing direct verwijderen, waardoor het profiel onbruikbaar wordt en een nieuwe uitgifte nodig is.
- Vergeten de oude fysieke zakelijke simkaart te deactiveren of te verwijderen bij een nummeroverstap.
- Automatisch schakelen van mobiele data aan laten staan in grensgebieden zonder rekening te houden met bundel- of roamingafspraken.

## Controle achteraf

- Controleer dat beide simprofielen zichtbaar zijn met duidelijke labels en zonder foutmelding zoals `Geen service`.
- Bevestig dat zakelijke apps (zoals e-mail, Teams en MFA-app) bereikbaar zijn via mobiele data.
- Informeer de gebruiker dat de eSIM bij een fabrieksreset of nieuw toestel opnieuw moet worden aangevraagd via de servicedesk.

---
id: servicedesk-laptop-oververhitting-ventilator-geluid-diagnose
title: Laptop oververhitting en luid ventilatorgeluid diagnosticeren
category: servicedesk
subcategory: Hardware en randapparatuur
description: Diagnosepad voor het onderscheiden van softwarebelasting, stofophoping en hardwaredefecten bij een hete of luidruchtige zakelijke laptop.
kind: troubleshooting
platform: Windows 10/11 / Mobiel
difficulty: gemiddeld
tech: [Servicedesk, Hardware, Windows, PowerShell]
tags: [laptop, oververhitting, overheating, ventilator, fan noise, thermal throttling, cpu belasting, koeling, bios, hardware diagnose]
wp: [B1-K1-W1, B1-K1-W2]
related: [trage-pc-diagnosepad, oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-externe-harde-schijf-niet-herkend-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en hardware-servicedeskrichtlijnen | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Systematisch vaststellen waarom een zakelijke laptop extreem warm wordt of een hard blazende of ratelende ventilator vertoont, en bepalen of de oorzaak ligt bij softwarebelasting, omgeving, firmware of een fysiek koelingsdefect.

## Diagnosestappen

1. **Klacht en gebruiksomstandigheden uitvragen.** Vraag wanneer het geluid of de hitte optreedt: direct na het opstarten, alleen tijdens Teams-vergaderingen met extern scherm, op het dockingstation of ook in ruststand. Vraag ook of het geluid constant suist (hoge toeren) of ratelt en schuurt (mechanisch defect).
   - **Beslismoment:** Ruikt de laptop verbrand, zwelt de behuizing of schakelt de laptop plotseling uit door hitte? Laat de gebruiker het apparaat direct uitschakelen, loskoppelen van de lader en innemen voor hardware-inspectie.
2. **Fysieke ventilatie en werkomgeving controleren.** Controleer of de laptop op een harde, vlakke ondergrond staat en of ventilatiesleuven aan de onder- en achterkant vrij zijn van stof, papier of een laptophoes. Let ook op gesloten gebruik in een laptopstandaard naast een warmtebron.
3. **CPU-, GPU- en energiebelasting meten.** Gebruik Taakbeheer of een alleen-lezen PowerShell-controle om processen met langdurig hoge processorbelasting en het actieve energieschema te bekijken.

```powershell safe
Get-Process | Sort-Object CPU -Descending | Select-Object -First 8 Name, Id, @{Name='CPU_s';Expression={[math]::Round($_.CPU,1)}}, @{Name='RAM_MB';Expression={[math]::Round($_.WorkingSet64/1MB,0)}}
powercfg /getactivescheme
Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue | Select-Object InstanceName, @{Name='TempC';Expression={[math]::Round(($_.CurrentTemperature/10)-273.15,1)}}
```

4. **Symptomen koppelen aan waarschijnlijke oorzaak.** Gebruik onderstaande tabel om de juiste vervolgstap te kiezen.

| Waarneming | Waarschijnlijke oorzaak | Actie servicedesk |
| --- | --- | --- |
| Hoge CPU door 1 app of browser | Vastgelopen proces, update of zware webapplicatie of Teams | Proces herstarten, updates afronden, werkgewoonte bespreken |
| Lage CPU maar ventilator op 100 procent | Verstopte koelribben, oude BIOS of thermisch profiel | Ventilatie inspecteren, BIOS/chipset-update via beheer inplannen |
| Ratelend, tikkend of schurend geluid | Versleten ventilatorlager of los onderdeel | Laptop niet openmaken bij garantie; hardware-reparatie aanmelden |
| Extreme hitte alleen tijdens laden | Defecte adapter, accuprobleem of verkeerd dockingstation | Originele voeding testen en accustatus controleren |

5. **Updates, stuurprogramma's en ingebouwde hardwaretest benutten.** Controleer of Windows Update, antivirusscans of Indexeren tijdelijk piekbelasting veroorzaken. Draai bij aanhoudende klachten zonder hoge belasting de ingebouwde fabrikantdiagnostiek (pre-boot hardware test) om de ventilatorsnelheid en temperatuursensoren te testen.
   - **Beslismoment:** Geeft de fabrikantdiagnostiek een ventilatorfout of temperatuurfout, of blijft de laptop na softwarecontrole boven normale bedrijfstemperaturen? Vervang de laptop via leenpool en escaleer naar tweedelijns werkplekbeheer of garantieleverancier.

## Voorbeeld

Uitvoer van de meting bij een laptop die continu hard blaast terwijl de gebruiker alleen e-mail leest:

```text output
Name              Id   CPU_s RAM_MB
----              --   ----- ------
msedge          4120  2845,6   1640
MsMpEng         2984   912,3    410
Teams           6048   540,1    780
SearchIndexer   3312   221,8    185

Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Balanced)

InstanceName          TempC
------------          -----
ACPI\ThermalZone\TZ01  86,4
```

De processorbelasting van een vastgelopen `msedge`-proces blijkt de boosdoener. Na het sluiten van het problematische tabblad en herstarten van de browser daalt de temperatuur binnen enkele minuten naar circa 52 graden en zakt de ventilator terug naar een rustig niveau.

## Veelvoorkomende fouten

- Perslucht van dichtbij in de ventilatiesleuven blazen terwijl de ventilator vrij kan meedraaien, wat lagers of elektronica kan beschadigen.
- De laptop zelf openschroeven voor het vervangen van koelpasta terwijl er nog zakelijke fabrieksgarantie op zit.
- Energiebeheer op `High performance` laten staan op een werkplek die dat niet nodig heeft, waardoor de CPU constant hoog geklokt blijft.
- Een ratelende ventilator afdoen als softwareprobleem zonder hardwaretest.

## Controle achteraf

- Observeer de laptop 10 tot 15 minuten tijdens normaal gebruik (inclusief een korte Teams-test indien relevant) en controleer of ventilatorgeluid en temperatuur stabiel blijven.
- Controleer in Taakbeheer dat de CPU-belasting in rust onder circa 10 procent zakt.
- Documenteer bevindingen, serienummer, gemeten waarden en eventuele garantie-escalatie duidelijk in het ticket.

---
id: servicedesk-externe-harde-schijf-niet-herkend-diagnosepad
title: Externe harde schijf of USB-opslag niet herkend diagnosticeren
category: servicedesk
subcategory: Hardware en randapparatuur
description: Gestructureerd diagnosepad wanneer Windows een externe SSD, HDD of USB-stick niet toont in Verkenner, inclusief controle op beleidsblokkades en stationsletters.
kind: troubleshooting
platform: Windows 10/11 / Mobiel
difficulty: gemiddeld
tech: [Servicedesk, Hardware, Windows, PowerShell]
tags: [externe harde schijf, usb-stick, external drive, schijfbeheer, disk management, stationsletter, raw, bitlocker, apparaatbeheer, opslag]
wp: [B1-K1-W1, B1-K1-W2]
related: [trage-pc-diagnosepad, oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-laptop-oververhitting-ventilator-geluid-diagnose]
status: practice
errorcodes: []
source: Microsoft Support en hardware-servicedeskrichtlijnen | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen waarom een externe harde schijf, SSD of USB-stick niet verschijnt in Windows Verkenner en een veilige oplossing kiezen zonder risico op dataverlies of het omzeilen van zakelijk USB-beveiligingsbeleid.

## Diagnosestappen

1. **Beveiligingsbeleid en basisaansluiting controleren.** Controleer eerst of verwisselbare opslag binnen de organisatie is toegestaan (bijvoorbeeld via Intune of Group Policy) en of BitLocker To Go vereist is. Sluit het apparaat vervolgens rechtstreeks aan op een USB-poort van de laptop zelf, niet via een ongevoede USB-hub of monitor.
   - **Beslismoment:** Krijgt de gebruiker een melding `Toegang geweigerd` of staat er in het bedrijfsbeleid dat externe USB-opslag geblokkeerd is? Probeer dit nooit te omzeilen; leg het beleid uit en verwijs naar het aanvraagproces voor een uitzondering of zakelijke cloudopslag.
2. **Fysieke signalen en kruistest uitvoeren.** Let op lampjes, trillingen en geluid bij een mechanische HDD. Test indien beschikbaar een andere geschikte USB-kabel en een andere USB-poort, en controleer zo mogelijk op een tweede beheerde werkplek.
   - **Beslismoment:** Maakt een mechanische schijf een herhalend klikkend geluid of wordt hij op geen enkele computer op hardwareniveau gezien? Stop verdere pogingen om de schijf te formatteren of te forceren; bij belangrijke data is escalatie voor datarecovery nodig.
3. **Detectie op schijf- en volumeniveau uitlezen in PowerShell.** Controleer met alleen-lezen opdrachten of Windows het apparaat wel ziet, maar bijvoorbeeld geen stationsletter heeft toegekend of een onbekend bestandssysteem meldt.

```powershell safe
Get-Disk | Select-Object Number, FriendlyName, BusType, OperationalStatus, PartitionStyle, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}
Get-Volume | Select-Object DriveLetter, FileSystemLabel, FileSystem, HealthStatus, DriveType, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}
Get-PnpDevice -Class DiskDrive, USB -Status Error, Degraded -ErrorAction SilentlyContinue | Select-Object Status, Class, FriendlyName, InstanceId
```

4. **Oorzaak en juiste vervolgactie bepalen.** Gebruik de uitkomst van Schijfbeheer of PowerShell om de volgende stap te kiezen.

| Status in Windows | Betekenis | Veilige vervolgactie |
| --- | --- | --- |
| Online, NTFS/exFAT, geen stationsletter | Schijf werkt, maar Verkenner toont geen letter | Stationsletter toewijzen in Schijfbeheer |
| Bestandssysteem `RAW` of `Niet-toegewezen` | Beschadigde partitietabel of macOS/Linux-indeling | Niet formatteren bij benodigde data; controleer herkomst en escaleer |
| Geel uitroepteken in Apparaatbeheer | Driverfout, USB-poortprobleem of onvoldoende stroom | Andere poort of kabel testen; driverstatus beoordelen |
| Zichtbaar maar vergrendeld met slotje | BitLocker-versleuteling actief | Herstelcode of wachtwoord invoeren via gebruiker |
| Nergens zichtbaar in `Get-Disk` of Apparaatbeheer | Defecte kabel, behuizing, poort of USB-blokkade | Kruistest op tweede werkplek en beleid controleren |

5. **Beheerde oplossing uitvoeren.** Wijs bij een ontbrekende stationsletter via Schijfbeheer (`diskmgmt.msc`) een vrije letter toe (bijvoorbeeld `E:` of `F:`, buiten bezette netwerkschijven). Vraag altijd expliciet aan de gebruiker of er belangrijke gegevens op de schijf staan voordat ooit over initialiseren of formatteren wordt nagedacht.

## Voorbeeld

Uitvoer waarbij een externe SSD wel door Windows is herkend, maar geen stationsletter heeft gekregen:

```text output
Number FriendlyName              BusType OperationalStatus PartitionStyle SizeGB
------ ------------              ------- ----------------- -------------- ------
0      NVMe SAMSUNG MZVL2512     NVMe    Online            GPT             476,9
1      SanDisk Extreme SSD       USB     Online            GPT             931,5

DriveLetter FileSystemLabel FileSystem HealthStatus DriveType SizeGB
----------- --------------- ---------- ------------ --------- ------
C           Windows         NTFS       Healthy      Fixed      475,8
            ProjectArchief  exFAT      Healthy      Fixed      931,5
```

Schijf 1 (`ProjectArchief`) is gezond (`Healthy`) en gebruikt `exFAT`, maar de kolom `DriveLetter` is leeg. Na het toewijzen van stationsletter `F:` verschijnt de schijf direct in Verkenner met alle bestanden intact.

## Veelvoorkomende fouten

- Direct klikken op `Schijf formatteren` wanneer Windows die melding geeft bij een `RAW`-schijf, waardoor gebruikersdata verloren gaan.
- Vergeten dat zakelijke netwerkschijven (zoals `H:` of `P:`) kunnen botsen met een automatisch toegekende stationsletter.
- Een externe harde schijf aansluiten op een zwakke voorpaneel- of monitorpoort die te weinig stroom levert.
- Een door beveiligingsbeleid geblokkeerde USB-stick aanzien voor een hardwaredefect.

## Controle achteraf

- Controleer of de schijf zichtbaar is in Verkenner en of een testbestand veilig kan worden geopend (en indien toegestaan opgeslagen).
- Leg de gebruiker uit hoe de schijf veilig wordt uitgeworpen via `Hardware veilig verwijderen` om nieuwe bestandssysteemfouten te voorkomen.
- Noteer in het ticket welk apparaat, welke oorzaak en welke veilige actie is uitgevoerd.

---
id: servicedesk-geblokkeerd-bestand-office-beveiligingswaarschuwing
title: Geblokkeerd Office-bestand en beveiligingswaarschuwing beoordelen
category: servicedesk
subcategory: Werkplekondersteuning
description: Veilige aanpak voor Office-meldingen zoals Beveiligde weergave en geblokkeerde macro's door Mark of the Web zonder organisatiebeleid te omzeilen.
kind: troubleshooting
platform: Windows 10/11 / Mobiel
difficulty: beginner
tech: [Servicedesk, Office, Windows, Security]
tags: [office, excel, word, beveiligingswaarschuwing, mark of the web, motw, macro geblokkeerd, protected view, beveiligde weergave, zone identifier, trust center]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-externe-harde-schijf-niet-herkend-diagnosepad, servicedesk-telefoon-dual-sim-esim-zakelijk-activeren]
status: practice
errorcodes: []
source: Microsoft Support en hardware-servicedeskrichtlijnen | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Office-beveiligingswaarschuwing zoals `Beveiligde weergave` of `Microsoft heeft de uitvoering van macro's geblokkeerd` zorgvuldig beoordelen op veiligheid en uitsluitend betrouwbare bestanden volgens het organisatiebeleid weer bruikbaar maken.

## Diagnosestappen

1. **Herkomst van het bestand controleren voordat je iets deblokkeert.** Vraag de gebruiker exact waar het Word- of Excel-bestand vandaan komt: e-mailbijlage van een externe partij, download uit de browser, Teams/SharePoint of een interne netwerkschijf.
   - **Beslismoment:** Was het bestand onverwacht, komt het van een onbekende externe afzender of vraagt het document dwingend om `Inhoud inschakelen` te klikken? Deblokkeer het bestand niet, laat de gebruiker het sluiten en escaleer direct naar Security of tweedelijn als mogelijke phishing of malware.
2. **Type waarschuwing herkennen.** Stel vast welke melding Office precies toont, omdat elke melding een andere oorzaak en oplossing heeft.

| Office-melding | Oorzaak | Veilige eerstelijns actie |
| --- | --- | --- |
| Gele balk `Beveiligde weergave` | Bestand gedownload van internet of geopend uit Outlook | Alleen bij vertrouwde bron op `Bewerken inschakelen` klikken |
| Rode balk `Macro's geblokkeerd` | Mark of the Web (`Zone.Identifier`) aanwezig op macrobestand | Herkomst verifiëren; pas na controle deblokkeren of naar vertrouwde locatie verplaatsen |
| Melding over geblokkeerd door beheerder | Group Policy of Intune verbiedt macro's volledig | Beleid niet omzeilen; escaleer voor beoordeling of digitaal ondertekenen |
| Alleen-lezen of vergrendeld bestand | Bestand nog open bij andere gebruiker of op SharePoint | Eerst huidige bewerker controleren, geen security-instelling aanpassen |

3. **Mark of the Web controleren met een alleen-lezen commando.** Windows markeert gedownloade bestanden op NTFS met een `Zone.Identifier`-stream (`ZoneId=3` betekent internet). Controleer dit veilig zonder het bestand te openen of direct te wijzigen.

```powershell safe
Get-Item -Path "C:\Users\m.jansen\Downloads\Urenstaat_2026.xlsm" -Stream Zone.Identifier -ErrorAction SilentlyContinue
Get-Content -Path "C:\Users\m.jansen\Downloads\Urenstaat_2026.xlsm" -Stream Zone.Identifier -ErrorAction SilentlyContinue
```

4. **Vertrouwd bestand gecontroleerd vrijgeven.** Als de herkomst en noodzaak van het bestand zijn bevestigd (bijvoorbeeld een officieel intern sjabloon dat via de browser is gedownload):
   - Laat de gebruiker het bestand eerst sluiten in Office.
   - Open in Verkenner de `Eigenschappen` van het bestand en controleer op het tabblad `Algemeen` of onderaan de optie `Blokkering opheffen` beschikbaar is.
   - Verplaats interne macrobestanden bij voorkeur naar de officieel ingerichte SharePoint-bibliotheek of vertrouwde netwerklocatie van de organisatie in plaats van ze vanuit `Downloads` te blijven gebruiken.
   - **Beslismoment:** Ontbreekt `Blokkering opheffen` of blijft Office macro's blokkeren na verplaatsing? Dan blokkeert centraal beheerbeleid ongetekende macro's. Maak een escalatieticket voor tweedelijns werkplekbeheer of applicatiebeheer.
5. **Geen globale beveiligingsinstellingen verlagen.** Schakel in het Vertrouwenscentrum (`Trust Center`) nooit `Alle macro's inschakelen` in en zet `Beveiligde weergave` niet uit om een eenmalig bestand te laten werken.

## Voorbeeld

Controle-uitvoer voor een gedownload Excel-bestand met macro's dat de rode beveiligingsbalk toont:

```text output
PSPath        : Microsoft.PowerShell.Core\FileSystem::C:\Users\m.jansen\Downloads\Urenstaat_2026.xlsm:Zone.Identifier
FileName      : C:\Users\m.jansen\Downloads\Urenstaat_2026.xlsm
Stream        : Zone.Identifier
Length        : 124

[ZoneTransfer]
ZoneId=3
ReferrerUrl=https://intranet.voorbeeldbedrijf.nl/formulieren/
HostUrl=https://intranet.voorbeeldbedrijf.nl/formulieren/Urenstaat_2026.xlsm
```

De `HostUrl` toont dat het bestand aantoonbaar van het eigen bedrijfsintranet komt en `ZoneId=3` verklaart waarom Office de macro's blokkeert. Na het sluiten van Excel en het opslaan op de vertrouwde afdelingsschijf werkt het sjabloon zonder de globale beveiliging te verzwakken.

## Veelvoorkomende fouten

- Zonder herkomstcontrole direct `Blokkering opheffen` aanvinken bij een onbekende factuur of bijlage van buiten de organisatie.
- De knop `Blokkering opheffen` zoeken terwijl het bestand nog in een ZIP-archief zit of nog geopend is in Excel.
- In het Vertrouwenscentrum alle macro's toestaan voor de hele werkplek, waardoor de laptop kwetsbaar wordt voor malware.
- Een verouderd `.xls`- of `.doc`-bestand met niet-ondertekende macro's ad hoc lokaal omzeilen in plaats van het bij applicatiebeheer te melden.

## Controle achteraf

- Open het geverifieerde bestand opnieuw in Office en controleer of de gebruiker veilig kan werken zonder rode blokkeerbalk.
- Controleer dat de instellingen in het Vertrouwenscentrum ongewijzigd en conform bedrijfsbeleid staan.
- Leg in het ticket de geverifieerde bron (`HostUrl` of interne eigenaar), de uitgevoerde stap en eventuele doorverwijzing naar applicatiebeheer vast.
