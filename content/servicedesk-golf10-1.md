---
id: sd-win11-verkenner-loopt-vast-herstellen
title: Windows 11 Verkenner (explorer.exe) loopt vast of herstart continu: diagnosepad
category: servicedesk
subcategory: Windows 11 en werkplek
description: Diagnoseer en herstel een vastlopende of continu herstartende Windows 11 Verkenner zonder dat de gebruiker direct al zijn werk verliest.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Verkenner, PowerShell]
tags: [verkenner, explorer.exe, vastlopen, taakbalk, snelle toegang, shell-extensie, sfc, servicedesk, werkplek]
wp: [B1-K1-W2, B1-K1-W3]
related: [taakbalk-startmenu-reageert-niet-diagnosepad, trage-pc-diagnosepad, sd-win11-zoeken-taakbalk-werkt-niet]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Windows Verkenner (`explorer.exe`) vastloopt, knippert de taakbalk, verdwijnen bureaubladpictogrammen of reageert het bestandsvenster helemaal niet meer. Met dit diagnosepad herstel je het proces veilig en spoor je de achterliggende oorzaak op, zoals een kapotte snelkoppeling in Snelle toegang, een niet-reagerende netwerkschijf of een defecte shell-extensie.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Taakbalk en bureaublad bevriezen eenmalig | Tijdelijke blokkade in `explorer.exe` of een netwerklocatie | Herstart alleen `explorer.exe` via Taakbeheer of PowerShell |
| Verkenner loopt vast zodra de gebruiker opent op `Start` / `Snelle toegang` | Verbroken netwerkpad of corrupte recente-bestandengeschiedenis | Wis de geschiedenis van Verkenner via `Opties voor Verkenner` |
| Verkenner crasht bij rechtsklikken op een bestand | Defecte contextmenu-extensie (shell-extensie) van een app van derden | Controleer toepassingslogboek (Event ID 1000) op defecte DLL |
| Verkenner loopt vast in een OneDrive- of SharePoint-map | Vastgelopen OneDrive-syncclient of verouderde bestandsstatus | Herstart OneDrive en controleer de synchronisatiestatus |
| Verkenner herstart continu in een lus na een update | Beschadigde systeembestanden of corrupt gebruikersprofiel | Voer `DISM` en `sfc /scannow` uit en test met een ander profiel |

## Stappenplan

1. Laat de gebruiker openstaande documenten opslaan (als de app nog reageert via `Ctrl + S`) voordat je de shell herstart.
2. Open Taakbeheer met `Ctrl + Shift + Esc`, zoek `Windows Verkenner` op het tabblad `Processen` en klik op `Opnieuw starten`.
3. Werkt de grafische interface niet, open dan een PowerShell-venster en herstart Verkenner en controleer direct de laatste crashes in het logboek.

```powershell safe
# Controleer recente crashes van explorer.exe in het toepassingslogboek (laatste 24 uur)
Get-WinEvent -FilterHashtable @{
    LogName   = 'Application'
    Id        = 1000
    StartTime = (Get-Date).AddDays(-1)
} -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -like '*explorer.exe*' } |
    Select-Object TimeCreated, Message -First 5
```

```powershell caution
# Herstart alleen Windows Verkenner (openstaande Verkenner-vensters sluiten)
Stop-Process -Name explorer -Force
```

4. Loopt Verkenner direct weer vast bij het openen, start dan `control folders` via `Win + R` om `Opties voor Verkenner` te openen.
5. Klik op het tabblad `Algemeen` bij `Privacy` op `Wissen` (Verkenner-geschiedenis wissen) en stel `Verkenner openen in` tijdelijk in op `Deze pc` in plaats van `Start`.
6. Controleer met `net use` of er niet-bereikbare netwerkschijven met status `Niet beschikbaar` gekoppeld staan die Verkenner laten wachten op een time-out.
7. Blijven crashes terugkomen met een verwijzing naar Windows-systeembestanden, voer dan als administrator een integriteitscontrole uit:

```cmd caution
DISM /Online /Cleanup-Image /RestoreHealth
sfc /scannow
```

## Voorbeeld

Hieronder zie je een realistische logboekuitvoer waarbij een PDF-preview-extensie van derden de oorzaak is van herhaalde Verkenner-crashes.

```text output
TimeCreated         Message
-----------         -------
09-12-2026 09:14:22 Naam van toepassing met fout: explorer.exe, versie: 10.0.22621.4317
                    Naam van module met fout: ShellPreviewExt.dll, versie: 4.2.1.0
                    Uitzonderingscode: 0xc0000005
                    Pad naar toepassing met fout: C:\WINDOWS\explorer.exe
                    Pad naar module met fout: C:\Program Files\PDFTool\ShellPreviewExt.dll
```

## Veelvoorkomende fouten

- De hele laptop laten herstarten zonder eerst Event ID 1000 uit te lezen, waardoor de foutieve module onbekend blijft.
- Vergeten te vragen of het probleem alleen optreedt in specifieke mappen (zoals een gedeelde netwerkschijf of OneDrive-map) of bij rechtsklikken.
- De knop `Taak beëindigen` in Taakbeheer gebruiken in plaats van `Opnieuw starten`, waardoor de gebruiker tegen een leeg scherm aankijkt tot `explorer.exe` handmatig weer wordt gestart.
- Het volledige Windows-profiel direct opnieuw aanmaken terwijl het wissen van de Verkenner-geschiedenis of het bijwerken van één applicatie voldoende was.

## Controle achteraf

- Test samen met de gebruiker het openen van Verkenner, navigeren naar `Deze pc`, een lokale map en een netwerk- of OneDrive-locatie, en klik rechts op een bestand.
- Noteer bij escalatie naar de 2e lijn (Werkplekbeheer) altijd de exacte `Naam van module met fout`, de uitzonderingscode uit Event ID 1000 en de Windows 11-buildversie (`winver`).

---
id: sd-win11-zoeken-taakbalk-werkt-niet
title: Windows 11 Zoeken in Startmenu werkt niet of geeft blanco resultaten oplossen
category: servicedesk
subcategory: Windows 11 en werkplek
description: Herstel een niet-reagerend of blanco zoekvenster in Windows 11 door SearchHost, de Windows Search-service en de zoekindex gericht te controleren.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Windows Search, PowerShell]
tags: [zoeken, startmenu, taakbalk, SearchHost, WSearch, indexering, blanco scherm, werkplek, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [taakbalk-startmenu-reageert-niet-diagnosepad, sd-win11-verkenner-loopt-vast-herstellen, trage-pc-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers klagen regelmatig dat typen in het Windows 11 Startmenu niets doet, dat het zoekvenster wit of zwart blijft, of dat bekende apps en bestanden niet meer worden gevonden. Met dit artikel herstel je de zoekfunctie stap voor stap zonder onnodige herinstallaties.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Typen in Startmenu reageert niet of venster blijft blanco | Vastgelopen proces `SearchHost.exe` | Beëindig `SearchHost.exe` zodat Windows het proces schoon herstart |
| Apps verschijnen wel, maar lokale bestanden en e-mails ontbreken | Gestopte `WSearch`-service of corrupte zoekindex | Controleer service `WSearch` en bouw de zoekindex opnieuw op |
| Zoeken in Startmenu duurt erg lang of toont draaiende stippen | Netwerk- of proxyblokkade op webzoekresultaten of hoge schijfbelasting | Controleer netwerkverbinding en schijfgebruik in Taakbeheer |
| Zoeken werkt in Verkenner ook niet voor Outlook-items | Outlook niet aangevinkt in Indexeringsopties | Controleer inbegrepen locaties via `control srchadmin.dll` |

## Stappenplan

1. Test eerst of het probleem alleen bij zoeken in het Startmenu speelt, of dat ook het Startmenu zelf en het toetsenbord niet reageren.
2. Controleer via PowerShell de status van het zoekproces en de Windows Search-service:

```powershell safe
# Controleer het actieve zoekproces en de Windows Search-service
Get-Process -Name SearchHost -ErrorAction SilentlyContinue | Select-Object Name, Id, CPU
Get-Service -Name WSearch | Select-Object Name, Status, StartType
```

3. Beëindig `SearchHost` als het venster blanco blijft of bevriest; Windows 11 start het proces automatisch opnieuw zodra de gebruiker weer op het zoekpictogram klikt.

```powershell caution
# Herstart het zoekproces van de gebruiker
Stop-Process -Name SearchHost -Force -ErrorAction SilentlyContinue
```

4. Staat de service `WSearch` op `Stopped` of `Disabled`, herstel dan als administrator het opstarttype en start de service:

```powershell caution
# Start de Windows Search-service opnieuw (vereist administratorrechten)
Set-Service -Name WSearch -StartupType Automatic
Restart-Service -Name WSearch
```

5. Worden lokale bestanden of Outlook-berichten nog steeds niet gevonden, open dan `Indexeringsopties` via `Win + R` met `control srchadmin.dll`.
6. Controleer onder `Wijzigen` of de juiste gebruikersmappen en `Microsoft Outlook` zijn aangevinkt.
7. Klik op `Geavanceerd` en kies bij `Problemen oplossen` voor `Opnieuw samenstellen` om de zoekindex schoon opnieuw op te bouwen. Informeer de gebruiker dat het opnieuw indexeren op de achtergrond enige tijd kan duren.

## Voorbeeld

Hieronder staat een voorbeelduitvoer van een succesvolle controle nadat `SearchHost` is herstart en `WSearch` weer actief is.

```text output
Name       Id   CPU
----       --   ---
SearchHost 8412 1,24

Name    Status  StartType
----    ------  ---------
WSearch Running Automatic
```

## Veelvoorkomende fouten

- Direct de zoekindex opnieuw opbouwen terwijl alleen `SearchHost.exe` was vastgelopen; een herstart van dat proces duurt enkele seconden, herindexeren vaak een uur.
- Vergeten de gebruiker te waarschuwen dat tijdens het opnieuw samenstellen van de index tijdelijk minder zoekresultaten verschijnen in Outlook en Verkenner.
- Aannemen dat het toetsenbord defect is, terwijl typen in Kladblok wel werkt en alleen de Windows-zoekinterface vastzit.
- Handmatig bestanden verwijderen uit `C:\ProgramData\Microsoft\Search` terwijl de `WSearch`-service nog draait, wat de indexdatabase verder beschadigt.

## Controle achteraf

- Laat de gebruiker in het Startmenu zoeken op een standaardapp (zoals `Kladblok` of `Excel`) en op een bekend lokaal document.
- Controleer bij Outlook-zoekproblemen of het aantal te indexeren items in `control srchadmin.dll` daadwerkelijk afloopt.
- Escaleer naar de 2e lijn als `WSearch` direct weer stopt met fouten in het gebeurtenislogboek (`Application` / `Search`) of als het probleem voor meerdere gebruikers na een recente Windows-update optreedt.

---
id: sd-win11-slaapstand-ontwaakt-niet-diagnose
title: Laptop ontwaakt niet uit slaapstand (Modern Standby) of loopt leeg in tas
category: servicedesk
subcategory: Windows 11 en werkplek
description: Analyseer met powercfg waarom een Windows 11-laptop niet uit slaapstand ontwaakt of heet en leeg uit de laptoptas komt.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, Modern Standby, Powercfg]
tags: [slaapstand, Modern Standby, S0, powercfg, sleepstudy, zwart scherm, accu leeg, laptoptas, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-win11-batterij-loopt-snel-leeg-powercfg, servicedesk-dockingstation-opladen-verbinding-diagnosepad, bsod-minidump-analyse-basis]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Windows 11-laptops gebruiken vrijwel altijd Modern Standby (`S0 Low Power Idle`) in plaats van de klassieke S3-slaapstand. Daardoor blijft de laptop soms op de achtergrond actief voor netwerkverkeer of updates, loopt de accu in de tas leeg, of blijft het scherm zwart na het openklappen. Met dit stappenplan onderzoek je de oorzaak gericht met `powercfg`.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Zwart scherm na openklappen, toetsenbordverlichting brandt wel | Vastgelopen grafische driver of dockingstation-handshake | Druk `Win + Ctrl + Shift + B` om de grafische driver te herstarten |
| Laptop wordt warm in de tas en accu is leeg | Modern Standby blijft netwerkactief of een USB-apparaat/proces houdt de CPU wakker | Genereer een `powercfg /sleepstudy`-rapport en controleer `powercfg /requests` |
| Laptop ontwaakt spontaan op het bureau | Muis, netwerkkaart of geplande Windows Update-taak wekt het systeem | Controleer met `powercfg /lastwake` en `powercfg /devicequery wake_armed` |
| Laptop herstart volledig in plaats van te ontwaken | BSOD of firmwarefout tijdens overgang naar of uit slaapstand | Controleer kritieke fouten (Event ID 41) en BIOS/chipset-updates |

## Stappenplan

1. Reageert een laptop op dit moment niet uit slaapstand, koppel eerst dockingstations en externe schermen los en druk op `Win + Ctrl + Shift + B` (er klinkt een pieptoon en het scherm knippert kort).
2. Blijft het scherm volledig zwart, houd de aan/uit-knop 10 tot 15 seconden ingedrukt voor een geforceerde herstart en start de laptop opnieuw op.
3. Open na het aanmelden een verhoogde opdrachtprompt of PowerShell-sessie (als administrator) en controleer welke slaapstanden actief zijn en welk apparaat de laptop laatst heeft gewekt:

```cmd safe
powercfg /a
powercfg /lastwake
powercfg /devicequery wake_armed
powercfg /requests
```

4. Genereer een Sleep Study-rapport om over de afgelopen dagen exact te zien welk proces of hardwareonderdeel de laptop in Modern Standby actief hield:

```cmd safe
mkdir C:\Temp 2>nul
powercfg /sleepstudy /output C:\Temp\sleepstudy.html
```

5. Open `C:\Temp\sleepstudy.html` in de browser en zoek sessies met een hoog stroomverbruik (rood gemarkeerd) en de bijbehorende *Top Offenders* (bijvoorbeeld een Wi-Fi-adapter, USB-controller of achtergronddienst).
6. Adviseer de gebruiker om bij vervoer in een tas de laptop eerst los te koppelen van de oplader voordat de klep wordt gesloten, of om tijdelijk `Sluimerstand` (`Hibernate`) te gebruiken bij lange reizen.
7. Controleer via de leverancierstool (zoals Dell Command Update, Lenovo Vantage of HP Image Assistant) of er updates beschikbaar zijn voor BIOS, chipset, grafische driver en Intel/AMD-energiebeheer.

## Voorbeeld

Hieronder zie je een voorbeelduitvoer van `powercfg /a` en `powercfg /lastwake` op een zakelijke Windows 11-laptop met Modern Standby.

```text output
De volgende slaapstanden zijn op dit systeem beschikbaar:
    Stand-by (S0 energiezuinige inactieve status) Netwerk verbonden
    Sluimerstand
    Snel opstarten

Aantal keren uit slaapstand gehaald - 1
Geschiedenis van uit slaapstand halen [0]
  Aantal bronnen voor uit slaapstand halen - 1
  Bron voor uit slaapstand halen [0]
    Type: Apparaat
    Instantiepad: PCI\VEN_8086&DEV_51F0&SUBSYS_00948086
    Beschrijvende naam: Intel(R) Wi-Fi 6E AX211 160MHz
```

## Veelvoorkomende fouten

- Proberen om via ongedocumenteerde registeraanpassingen geforceerd S3-slaapstand aan te zetten op hardware die alleen S0 Modern Standby ondersteunt; dit leidt vaak tot instabiliteit.
- De melding afdoen als een slechte accu zonder eerst `powercfg /sleepstudy` te bekijken.
- Vergeten te vragen of de gebruiker de klep sluit terwijl de USB-C-oplader nog aangesloten is (Windows wisselt dan soms niet direct naar het energiezuinige accubeleid).
- Een eenmalige zwarte-schermmelding direct als moederborddefect bestempelen zonder `Win + Ctrl + Shift + B` en driverupdates te testen.

## Controle achteraf

- Test tweemaal het sluiten en openen van de laptopklep (zowel op accu als aangesloten op het dockingstation) en controleer of het scherm binnen enkele seconden ontwaakt.
- Voeg bij escalatie naar de 2e lijn het bestand `sleepstudy.html`, het exacte laptopmodel, de BIOS-versie en eventuele Event ID 41-meldingen toe aan het ticket.

---
id: sd-win11-klembordgeschiedenis-knipprogramma
title: Windows Klembordgeschiedenis en Knipprogramma werken niet: rechten en herstel
category: servicedesk
subcategory: Windows 11 en werkplek
description: Los problemen op met Win + V (Klembordgeschiedenis) en Win + Shift + S (Knipprogramma) door beleid, meldingen, services en app-herstel te controleren.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Knipprogramma, PowerShell]
tags: [klembord, Win+V, knipprogramma, Snipping Tool, Win+Shift+S, screenshot, beleid, cbdhsvc, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-win11-windows-security-beheerd-door-organisatie, sd-win11-verkenner-loopt-vast-herstellen, taakbalk-startmenu-reageert-niet-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers gebruiken dagelijks `Win + V` voor Klembordgeschiedenis en `Win + Shift + S` voor het Knipprogramma (*Snipping Tool*). Wanneer deze functies niet openen, geen melding tonen of uitgegrijsd zijn, ligt de oorzaak meestal bij een uitgeschakelde instelling, een groepsbeleid vanuit beveiliging, uitgeschakelde meldingen of een corrupte Store-app.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Klembordgeschiedenis staat grijs met melding over organisatiebeleid | Bewust beleid via Intune of GPO (datalekpreventie) | Controleer beleid en leg de gebruiker uit dat dit organisatierichtlijn is |
| `Win + V` opent niets en instelling staat aan | Klembord-gebruikersservice (`cbdhsvc`) is gestopt | Controleer en herstart `cbdhsvc_*` of meld opnieuw aan |
| `Win + Shift + S` maakt wel een knipsel, maar er verschijnt geen pop-up om te bewerken | Meldingen voor Knipprogramma of Niet storen (`Focus`) staan uit | Zet meldingen voor Knipprogramma aan in `Instellingen > Systeem > Meldingen` |
| Knipprogramma crasht direct of geeft fout bij openen | Corrupte Microsoft Store-app of onjuiste systeemdatum/certificaat | Herstel of stel Knipprogramma opnieuw in via `Geïnstalleerde apps` |

## Stappenplan

1. Open `Instellingen > Systeem > Klembord` en controleer of `Klembordgeschiedenis` is ingeschakeld. Staat bovenin de melding `Sommige instellingen worden beheerd door uw organisatie`, dan is klembordgeschiedenis of cloudsynchronisatie bewust uitgeschakeld door de beheerder.
2. Controleer via PowerShell of de klembordservice draait en of het Knipprogramma (`Microsoft.ScreenSketch`) correct is geregistreerd:

```powershell safe
# Controleer Klembord-gebruikersservice en Knipprogramma-pakket
Get-Service -Name 'cbdhsvc*' | Select-Object Name, Status, StartType
Get-AppxPackage -Name 'Microsoft.ScreenSketch' | Select-Object Name, Version, Status
```

3. Werkt `Win + Shift + S` helemaal niet, controleer dan of een andere applicatie (zoals Dropbox, OneDrive-schermafbeeldingen of een screenshottool van derden) de `Print Screen`-toets of sneltoets heeft overgenomen.
4. Verschijnt de melding rechtsonder niet na het maken van een knipsel:
   - Ga naar `Instellingen > Systeem > Meldingen`.
   - Controleer of `Niet storen` is uitgeschakeld.
   - Scroll naar `Knipprogramma` en zet meldingen op `Aan`.
5. Crasht het Knipprogramma bij het starten, ga naar `Instellingen > Apps > Geïnstalleerde apps`, zoek `Knipprogramma`, klik op de drie puntjes > `Geavanceerde opties` en kies eerst `Herstellen`. Werkt het daarna nog niet, kies dan `Opnieuw instellen`.
6. Controleer ook of de Windows-datum en -tijd juist staan; een verkeerde systeemtijd kan het opstarten van ingebouwde Windows-apps blokkeren.

## Voorbeeld

Hieronder staat een voorbeelduitvoer van een gezonde status voor zowel de klembordservice als het Knipprogramma.

```text output
Name          Status  StartType
----          ------  ---------
cbdhsvc_4a9c2 Running Manual

Name                   Version          Status
----                   -------          ------
Microsoft.ScreenSketch 11.2409.25.0     Ok
```

## Veelvoorkomende fouten

- Proberen om een door Intune of GPO uitgegrijsde klembordinstelling lokaal te omzeilen in het register; bij de volgende beleidsverversing wordt dit overschreven en mogelijk schend je het beveiligingsbeleid.
- Denken dat `Win + Shift + S` stuk is terwijl de schermafbeelding wel op het klembord staat en alleen de Windows-meldingen (of `Niet storen`) de pop-up onderdrukken.
- De gebruiker direct een losse screenshottool van internet laten installeren, terwijl het herstellen van de standaardapp binnen één minuut werkt.

## Controle achteraf

- Test samen met de gebruiker `Win + V` (kopieer twee korte testregels en plak de eerste regel via het klembordmenu).
- Test `Win + Shift + S`, controleer of het knipsel zowel te plakken is met `Ctrl + V` als opgeslagen wordt in `Afbeeldingen\Schermopnamen`.
- Escaleer naar de 2e lijn als `Microsoft.ScreenSketch` volledig ontbreekt of niet hersteld kan worden door een geblokkeerde Microsoft Store.

---
id: sd-win11-tijd-datum-loopt-verkeerd-sync
title: Windows-klok loopt achter of verkeerde tijdzone na reis of CMOS-batterij
category: servicedesk
subcategory: Windows 11 en werkplek
description: Herstel een verkeerde datum, tijd of tijdzone in Windows 11 met w32tm en tzutil om aanmeld- en certificaatfouten te voorkomen.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Windows Time, NTP]
tags: [kloktijd, tijdzone, w32tm, tzutil, NTP, CMOS-batterij, Kerberos, tijd synchroniseren, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-kloktijd-fout-kerberos-certificaat-gevolgen, sd-win11-klembordgeschiedenis-knipprogramma, windows-update-fouten-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een afwijkende systeemklok van meer dan vijf minuten veroorzaakt op zakelijke Windows 11-werkplekken direct vervolgproblemen: Kerberos-aanmeldingen mislukken, MFA-codes worden afgewezen, browsers geven certificaatfouten en Teams of Outlook synchroniseren niet meer. Met dit stappenplan herstel je de tijdzone en tijdsynchronisatie correct.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Klok staat exact hele uren verkeerd (bijv. 1 of 6 uur) | Verkeerde tijdzone of automatische tijdzone uitgeschakeld na reis | Controleer en herstel tijdzone via `tzutil` of `Instellingen > Tijd en taal` |
| Klok springt na elke volledige herstart terug naar oude datum | Lege CMOS-batterij op het moederbord (vooral bij oudere desktops/laptops) | Synchroniseer tijd tijdelijk en meld hardwarevervanging aan bij werkplekbeheer |
| Klok wijkt enkele minuten af op een thuiswerkplek | `w32time`-service gestopt of UDP-poort 123 (NTP) geblokkeerd | Controleer tijdbron en forceer synchronisatie met `w32tm` |
| Domein-laptop synchroniseert niet meer met interne tijdbron | Geen verbinding met domeincontroller (VPN uit) en geen fallback naar NTP | Laat gebruiker verbinden met VPN of kantoornetwerk en voer `w32tm /resync` uit |

## Stappenplan

1. Controleer eerst of het probleem een **tijdzoneverschil** is (exact hele uren) of een **echte klokafwijking** (minuten, dagen of jaren).
2. Open PowerShell of Opdrachtprompt en bekijk de huidige tijdzone, de status van de Windows Time-service en de gebruikte tijdbron:

```cmd safe
tzutil /g
w32tm /query /status
w32tm /query /source
```

3. Staat de tijdzone verkeerd voor een gebruiker in Nederland, stel deze dan in via `Instellingen > Tijd en taal > Datum en tijd` of met onderstaand commando (als administrator):

```cmd caution
tzutil /s "W. Europe Standard Time"
```

4. Controleer of de service `w32time` draait en forceer een directe tijdsynchronisatie (als administrator):

```powershell caution
Start-Service -Name w32time
w32tm /resync /force
```

5. Geeft `w32tm /query /source` de waarde `Local CMOS Clock` of `Free-running System Clock` terug terwijl de gebruiker op een domein-laptop thuiswerkt, laat de gebruiker dan eerst de zakelijke VPN verbinden en voer daarna opnieuw `w32tm /resync /force` uit.
6. Vraag bij herhaalde tijdssprongen na uitschakelen of het apparaat een desktop of oudere laptop betreft; een lege CMOS-batterij (vaak CR2032) veroorzaakt dat BIOS-tijd verloren gaat zodra de netspanning wegvalt.

## Voorbeeld

Hieronder zie je een gezonde uitvoer van `tzutil /g` en `w32tm /query /status` op een werkplek die synchroniseert met een domeincontroller.

```text output
W. Europe Standard Time

Schrikkelindicator: 0(geen waarschuwing)
Stratum: 3 (secundaire referentie - gesynchroniseerd met (S)NTP)
Bron: dc01.bedrijf.local
Laatste geslaagde synchronisatietijd: 09-12-2026 10:15:42
```

## Veelvoorkomende fouten

- De tijd handmatig één uur vooruit of achteruit zetten terwijl eigenlijk de tijdzone verkeerd staat; bij de eerstvolgende NTP-synchronisatie of zomertijdwissel springt de tijd weer verkeerd.
- Vergeten dat een gebruiker met een grote klokafwijking mogelijk geen geldige VPN- of Kerberos-sessie kan opbouwen voordat de tijd grofweg goed is gezet.
- Geen rekening houden met een lege CMOS-batterij bij een systeem dat elke maandagochtend op een datum van jaren geleden staat.
- Alleen naar de klok rechtsonder kijken zonder de datum (dag, maand, jaar) te controleren.

## Controle achteraf

- Controleer dat datum, tijd én tijdzone kloppen en dat `w32tm /query /source` een geldige tijdbron toont (domeincontroller of `time.windows.com`).
- Laat de gebruiker opnieuw een HTTPS-website, Outlook en Teams openen om te bevestigen dat certificaat- en aanmeldfouten zijn verdwenen.
- Meld bij terugkerend tijdverlies na stroomuitval een vervolgticket aan bij hardwarebeheer voor vervanging van de CMOS-batterij.

---
id: sd-win11-bitlocker-herstelsleutel-scherm-hulp
title: Gebruiker krijgt blauw BitLocker-herstelscherm bij opstarten: servicedesk-stappenplan
category: servicedesk
subcategory: Windows 11 en werkplek
description: Begeleid gebruikers veilig door het blauwe BitLocker-herstelscherm na identiteitsverificatie en controleer achteraf waarom BitLocker werd getriggerd.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, BitLocker, Microsoft Intune]
tags: [BitLocker, herstelsleutel, blauw scherm, TPM, Secure Boot, Intune, identiteitsverificatie, opstarten, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [windows-update-fouten-diagnosepad, servicedesk-dockingstation-opladen-verbinding-diagnosepad, sd-win11-windows-security-beheerd-door-organisatie]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een blauw BitLocker-herstelscherm blokkeert de toegang tot de hele laptop en levert vaak direct stress op bij de gebruiker. BitLocker vraagt deze 48-cijferige herstelsleutel wanneer de opstartintegriteit is gewijzigd (bijvoorbeeld na een BIOS-update, dockingstation-wijziging of TPM-reset). Met deze procedure help je de gebruiker veilig weer op weg zonder beveiligingsrisico's.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Blauw BitLocker-scherm na een Windows- of BIOS-update | Firmware- of Secure Boot-meting (PCR) is gewijzigd tijdens update | Verifieer gebruiker, verstrek herstelsleutel en controleer daarna BitLocker-status |
| Scherm verschijnt alleen wanneer laptop aan een dockingstation of USB-hub hangt | Extern apparaat wijzigt opstartvolgorde of PCIe/DMA-configuratie | Koppel dock en USB-sticks los, herstart eerst één keer zonder randapparatuur |
| Herstelsleutel werkt, maar bij elke herstart vraagt Windows er opnieuw om | TPM-protector is niet gesynchroniseerd of BitLocker-herstelstatus blijft actief | Controleer protectors met `manage-bde` en onderbreek/hervat BitLocker na aanmelden |
| Sleutel-ID is niet te vinden in Intune of Active Directory | Apparaat is niet zakelijk beheerd of sleutel staat in persoonlijk Microsoft-account | Controleer serienummer in CMDB en vraag of het een zakelijke of privélaptop is |

## Stappenplan

1. **Verifieer eerst de identiteit van de beller** volgens het geldende verificatieprotocol van de organisatie (bijvoorbeeld terugbellen op bekend zakelijk nummer, controle personeelsnummer of videoverificatie). Geef een BitLocker-herstelsleutel nooit zonder verificatie af.
2. Vraag de gebruiker om alle USB-sticks en het dockingstation los te koppelen en de laptop één keer opnieuw op te starten. Soms verdwijnt het scherm direct als een extern opstartapparaat de oorzaak was.
3. Blijft het blauwe scherm staan, vraag dan naar de eerste 8 tekens van de **Herstelsleutel-ID** (`Key ID`) die op het scherm staat, samen met de apparaatnaam of het serienummer op de sticker onderop de laptop.
4. Zoek de bijbehorende 48-cijferige herstelsleutel op in **Microsoft Intune** (`Apparaten > Alle apparaten > [Apparaat] > Herstelsleutels`), **Microsoft Entra ID** of Active Directory (afhankelijk van de organisatie). Controleer of de eerste 8 tekens van de Sleutel-ID exact overeenkomen.
5. Lees de 48-cijferige sleutel rustig per blok van 6 cijfers voor (alleen cijfers 0-9; de streepjes worden automatisch geplaatst) en laat de gebruiker op `Enter` drukken.
6. Zodra Windows is opgestart en de gebruiker is aangemeld, controleer als beheerder (of laat de 2e lijn controleren) of de BitLocker-beveiliging weer op `Aan` staat en of TPM als protector actief is:

```cmd safe
manage-bde -status C:
manage-bde -protectors -get C:
```

7. Vraagt de laptop bij een test-herstart opnieuw om de herstelsleutel, schakel dan op een verhoogde opdrachtprompt de BitLocker-beveiliging kort uit (onderbreken, niet ontsleutelen!) en hervat deze direct om de TPM-meting te vernieuwen:

```cmd caution
manage-bde -protectors -disable C:
manage-bde -protectors -enable C:
```

## Voorbeeld

Hieronder staat een voorbeeld van een correct afgehandeld BitLocker-ticket op de 1e lijn.

```text output
Melding           : M2612-0318 - Blauw BitLocker-scherm na ochtendupdate
Verificatie       : Gebruiker teruggebeld op geregistreerd zakelijk mobiel nummer (akkoord)
Apparaat          : LPT-FIN-0412
Sleutel-ID (8)    : A7C49B12
Bron herstelsleutel: Microsoft Intune (Herstelsleutels)
Actie             : Herstelsleutel per blok van 6 cijfers doorgegeven; Windows startte direct door.
Nabehandeling     : Herstart getest zonder dock en met dock -> geen nieuw BitLocker-scherm.
                    manage-bde -status C: toont Beveiligingsstatus: Beveiliging is ingeschakeld.
```

## Veelvoorkomende fouten

- De 48-cijferige herstelsleutel per e-mail of chat versturen of opslaan in het openbare tekstveld van het ticket; dit is een ernstig beveiligingsrisico.
- De herstelsleutel voorlezen zonder eerst te controleren of de `Sleutel-ID` op het scherm overeenkomt met de sleutel in Intune (een apparaat kan meerdere historische sleutels hebben).
- `manage-bde -off` uitvoeren in plaats van `-protectors -disable`; met `-off` ontsleutel je de hele schijf, wat uren duurt en het apparaat onbeveiligd achterlaat.
- De melding sluiten zonder één keer opnieuw op te starten om te testen of het BitLocker-scherm definitief wegblijft.

## Controle achteraf

- Laat de gebruiker één gecontroleerde herstart uitvoeren om te bevestigen dat Windows weer normaal opstart tot het aanmeldscherm.
- Noteer in het ticket dat identiteitsverificatie heeft plaatsgevonden en welke `Sleutel-ID` is gebruikt, maar sla **nooit** de 48-cijferige sleutel zelf op in het ticket.
- Escaleer naar de 2e lijn of Security als de gebruiker meldt dat er geen update is geweest en er mogelijk sprake is van hardwaremanipulatie of een defecte TPM-chip.

---
id: sd-win11-geluid-verkeerd-uitvoerapparaat
title: Geen geluid op laptop of monitor na koppelen dockingstation of HDMI-kabel
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los geluidsproblemen op na het aansluiten van een dockingstation, HDMI-monitor of headset door het standaard uitvoerapparaat, volumemixer en audioservices te controleren.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Audio, Dockingstation]
tags: [geluid, audio, HDMI, dockingstation, uitvoerapparaat, headset, Teams, Audiosrv, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-dockingstation-opladen-verbinding-diagnosepad, servicedesk-dubbele-monitor-resolutie-volgorde-diagnosepad, sd-win11-scaling-onscherpe-apps-dpi]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een gebruiker een laptop aansluit op een USB-C-dockingstation of een externe monitor via HDMI of DisplayPort, schakelt Windows 11 vaak automatisch over naar de audio-uitgang van de monitor of het dock. Als de monitor geen ingebouwde luidsprekers heeft (of het volume op nul staat), lijkt het geluid volledig verdwenen. Met dit diagnosepad herstel je de juiste geluidsroute binnen enkele minuten.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Geen geluid zodra monitor of dock wordt aangesloten | Windows kiest automatisch HDMI/DisplayPort-monitor als standaarduitvoer | Selecteer laptopspeakers of headset via het geluidspictogram op de taakbalk |
| Wel geluid in browser, maar niet in Microsoft Teams | Teams gebruikt een ander geselecteerd audioapparaat dan Windows | Controleer `Instellingen > Apparaten` in Microsoft Teams |
| Rood kruisje door luidsprekerpictogram op de taakbalk | Windows Audio-service (`Audiosrv`) gestopt of audiodriver uitgeschakeld | Controleer `Audiosrv` en `AudioEndpointBuilder` en bekijk Apparaatbeheer |
| Geluid valt alleen weg voor één specifieke applicatie | App staat gedempt in de Windows Volumemixer | Open `Instellingen > Systeem > Geluid > Volumemixer` en herstel het schuifje |

## Stappenplan

1. Klik rechtsonder op de taakbalk op het pictogram voor netwerk/geluid (`Win + A`) en klik op het pijltje naast de volumeschuif (`Geluidsuitvoer selecteren`).
2. Kies het gewenste uitvoerapparaat (bijvoorbeeld `Luidsprekers (Realtek(R) Audio)` of de aangesloten USB/Bluetooth-headset) in plaats van de externe monitor.
3. Speel een testgeluid af. Open bij blijvende klachten het klassieke geluidsvenster via `Win + R` met `mmsys.cpl` om op het tabblad `Afspelen` het juiste apparaat als **Standaardapparaat** én **Standaardcommunicatieapparaat** in te stellen.
4. Controleer via PowerShell of de Windows-audioservices actief zijn en welke audio-eindpunten Windows herkent:

```powershell safe
# Controleer audioservices en herkende audio-apparaten
Get-Service -Name Audiosrv, AudioEndpointBuilder | Select-Object Name, Status, StartType
Get-PnpDevice -Class AudioEndpoint | Where-Object { $_.Status -eq 'OK' } | Select-Object Status, FriendlyName
```

5. Is het geluid alleen stil in één programma (zoals Chrome, Edge of Teams), open dan via `Win + R` de volumemixer met `ms-settings:apps-volume` en controleer of die app niet gedempt is of naar een ander uitvoerapparaat stuurt.
6. Gebruikt de gebruiker een USB-headset op het dockingstation en stoort het geluid of blijft de microfoon dood, test de headset dan direct op een USB-poort van de laptop zelf om het dock als oorzaak uit te sluiten.
7. Schakel desgewenst in `mmsys.cpl` het ongebruikte monitor-audioapparaat uit (rechtsklik > `Uitschakelen`) als de monitor geen speakers heeft, zodat Windows er bij toekomstig aankoppelen niet steeds naar terugschakelt.

## Voorbeeld

Hieronder staat de PowerShell-uitvoer op een laptop waarbij zowel de interne speakers, een headset als een HDMI-monitor actief zijn.

```text output
Name                 Status  StartType
----                 ------  ---------
AudioEndpointBuilder Running Automatic
Audiosrv             Running Automatic

Status FriendlyName
------ ------------
OK     DELL U2723QE (Intel(R) Display Audio)
OK     Luidsprekers (Realtek(R) Audio)
OK     Headset-oortelefoon (Jabra Evolve2 65)
```

## Veelvoorkomende fouten

- Direct audiodrivers verwijderen en opnieuw installeren terwijl Windows simpelweg de HDMI-monitor zonder speakers als standaarduitvoer had gekozen.
- Vergeten dat een headset met fysieke mute-knop of volumewieltje op de kabel het geluid los van Windows kan blokkeren.
- Alleen het Windows-standaardapparaat aanpassen en niet controleren of Microsoft Teams nog naar een oud apparaat verwijst.
- Niet testen met een kort testgeluid in `mmsys.cpl` (rechtsklik > `Testen`), waardoor je niet zeker weet of het een Windows-probleem of een website-/app-probleem is.

## Controle achteraf

- Laat de gebruiker een testgeluid afspelen én een korte testoproep doen in Microsoft Teams (inclusief microfoontest).
- Koppel het dockingstation eenmaal los en weer vast om te verifiëren dat het juiste uitvoerapparaat behouden blijft.
- Escaleer naar de 2e lijn als in Apparaatbeheer een geel uitroepteken staat bij de audiocontroller of als het probleem na herinstallatie van de driver terugkeert.

---
id: sd-win11-scaling-onscherpe-apps-dpi
title: Onscherpe tekst of te kleine knoppen op 4K-monitor en laptopscherm (DPI-schaling)
category: servicedesk
subcategory: Windows 11 en werkplek
description: Verhelp wazige lettertypen, te grote vensters of onleesbaar kleine knoppen bij combinaties van een laptopscherm en een externe monitor met verschillende DPI-schaling.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, DPI-schaling, Beeldscherminstellingen]
tags: [DPI, schaling, 4K, onscherp, wazige tekst, monitor, beeldscherm, compatibiliteit, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [office-wazig-extern-scherm, servicedesk-dubbele-monitor-resolutie-volgorde-diagnosepad, sd-win11-geluid-verkeerd-uitvoerapparaat]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel moderne laptops hebben een compact scherm met hoge resolutie (standaard 150% schaling), terwijl een externe kantoormonitor vaak op 100% of 125% staat. Wanneer gebruikers applicaties tussen deze schermen slepen of de laptop aankoppelen aan een dock, kunnen vooral oudere Win32-apps wazig worden of extreem kleine knoppen tonen. Met dit stappenplan los je DPI-schalingsproblemen structureel op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Alle apps worden wazig na aankoppelen op extern scherm | Windows-sessie gestart op 150% laptopscherm en daarna verplaatst naar 100% hoofdscherm | Stel het externe scherm in als hoofdscherm en laat de gebruiker af- en opnieuw aanmelden |
| Alleen één oudere zakelijke applicatie (ERP/boekhouding) is wazig of te klein | Applicatie ondersteunt geen Per-Monitor DPI-schaling | Pas per app de hoge DPI-compatibiliteitsinstelling aan |
| Alles op de monitor is uitgerekt of onscherp | Verkeerde schermresolutie gekozen in plaats van aanbevolen resolutie | Zet resolutie op `(Aanbevolen)` in `Beeldscherminstellingen` |
| Alleen Microsoft Office-apps zijn wazig op het tweede scherm | Office-instelling voor schermoptimalisatie staat op compatibiliteit | Stel in Office `Optimaliseren voor beste weergave` in en herstart Office |

## Stappenplan

1. Open `Instellingen > Systeem > Beeldscherm` (of via `Win + R` met `ms-settings:display`).
2. Controleer per aangesloten beeldscherm of de **Beeldschermresolutie** op de optie `(Aanbevolen)` staat.
3. Controleer via PowerShell desgewenst snel de actieve resolutie en driverversie van de grafische adapter:

```powershell safe
# Controleer huidige resolutie en driverversie van de beeldschermadapter
Get-CimInstance -ClassName Win32_VideoController |
    Select-Object Name, CurrentHorizontalResolution, CurrentVerticalResolution, DriverVersion
```

4. Controleer de **Schaal** per scherm (bijvoorbeeld 150% op een 14-inch laptop, 100% op een 24-inch Full HD-monitor of 150% op een 27-inch 4K-monitor).
5. Werkt de gebruiker voornamelijk op het externe scherm, vink dan bij dat scherm `Dit scherm als mijn hoofdscherm instellen` aan en laat de gebruiker **volledig afmelden en opnieuw aanmelden** (alleen vergrendelen is niet genoeg).
6. Blijft één specifieke oudere applicatie onscherp of te klein:
   - Klik met de rechtermuisknop op de snelkoppeling of het `.exe`-bestand van de app en kies `Eigenschappen`.
   - Ga naar het tabblad `Compatibiliteit` en klik op `Hoge DPI-instellingen wijzigen`.
   - Vink `Gedrag van hoge DPI-schaling overschrijven` aan en test achtereenvolgens `Systeem (Uitgebreid)` (vaak het scherpst bij tekst) of `Toepassing`.
   - Klik op `OK` en herstart de betreffende applicatie.

## Voorbeeld

Hieronder zie je een voorbeeld van een gemengde werkplek waarbij de gebruiker een 4K-scherm gebruikt en een oudere applicatie via DPI-overschrijving is opgelost.

```text output
Name                         CurrentHorizontalResolution CurrentVerticalResolution DriverVersion
----                         --------------------------- ------------------------- -------------
Intel(R) Iris(R) Xe Graphics 3840                        2160                      31.0.101.5333

Ticketnotitie:
- Hoofdscherm ingesteld op externe 27-inch 4K-monitor (3840x2160, schaal 150%).
- Gebruiker opnieuw aangemeld: Edge, Outlook en Teams direct haarscherp.
- Voor legacy-app FactuurBeheer.exe DPI-overschrijving ingesteld op 'Systeem (Uitgebreid)'.
```

## Veelvoorkomende fouten

- De schermresolutie verlagen om tekst groter te maken in plaats van de Windows-schaalfactor aan te passen; een lagere resolutie maakt het hele beeld wazig.
- Vergeten om na het wijzigen van het hoofdscherm of de schaalfactor de gebruiker echt af te melden en opnieuw aan te melden.
- Aangepaste schaalpercentages (zoals 117%) invoeren in de geavanceerde instellingen; houd vast aan standaardwaarden zoals 100%, 125%, 150% of 175%.
- Niet controleren of het probleem zich alleen voordoet binnen een Remote Desktop- of Citrix-sessie, waar schaling apart kan worden ingesteld.

## Controle achteraf

- Open samen met de gebruiker de twee belangrijkste dagelijkse applicaties, sleep een venster tussen laptopscherm en externe monitor en controleer of tekst en knoppen scherp en klikbaar blijven.
- Leg bij specifieke legacy-applicaties de werkende DPI-instelling vast in het ticket zodat collega's deze oplossing direct kunnen hergebruiken.

---
id: sd-win11-batterij-loopt-snel-leeg-powercfg
title: Laptopaccu loopt extreem snel leeg: diagnose met powercfg /batteryreport
category: servicedesk
subcategory: Hardware en randapparatuur
description: Meet accucapaciteit, laadcycli en stroomvreters op een Windows 11-laptop met powercfg /batteryreport om slijtage van softwareproblemen te onderscheiden.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Powercfg, Energiebeheer]
tags: [batterij, accu, powercfg, batteryreport, slijtage, laadcycli, energiebeheer, laptop, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-win11-slaapstand-ontwaakt-niet-diagnose, trage-pc-diagnosepad, servicedesk-dockingstation-opladen-verbinding-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker meldt dat de laptopaccu binnen een uur leeg is, moet de servicedesk snel bepalen of de fysieke accu versleten is (hardwarevervanging) of dat achtergrondprocessen, helderheid of Modern Standby de oorzaak zijn (software/instelling). Met `powercfg /batteryreport` maak je binnen enkele seconden een objectief rapport voor diagnose en eventuele garantieaanvraag.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| `Full Charge Capacity` is minder dan ~60-70% van `Design Capacity` | Fysieke accuslijtage of defecte accucel | Voeg `battery-report.html` toe aan ticket en start accuvervanging |
| Accucapaciteit is gezond (>85%), maar accu toch binnen 2 uur leeg | Hoog CPU/GPU-gebruik door app, schermhelderheid 100% of energiemodus `Beste prestaties` | Controleer `Instellingen > Systeem > Aan/uit en accu > Accugebruik` |
| Accu loopt snel leeg terwijl klep dicht zit | Laptop blijft actief in Modern Standby | Voer aanvullend `powercfg /sleepstudy` uit |
| Batterijpercentage blijft hangen op 0% of 80% aan de lader | Oplaadlimiet in BIOS/leverancierstool (bijv. 80%-bescherming) of defecte adapter | Controleer Dell Power Manager / Lenovo Vantage / HP BIOS en test andere lader |

## Stappenplan

1. Open een opdrachtprompt of PowerShell-venster en genereer het Windows-accurapport:

```cmd safe
mkdir C:\Temp 2>nul
powercfg /batteryreport /output C:\Temp\battery-report.html
```

2. Open `C:\Temp\battery-report.html` in Edge of Chrome en bekijk onder **Installed batteries** de drie kernwaarden:
   - `DESIGN CAPACITY` (oorspronkelijke fabriekscapaciteit in mWh)
   - `FULL CHARGE CAPACITY` (huidige maximale laadcapaciteit in mWh)
   - `CYCLE COUNT` (aantal volledige laadcycli, indien door de hardware gerapporteerd)
3. Bereken de accugezondheid: `(Full Charge Capacity / Design Capacity) * 100%`. Ligt dit onder de organisatiegrens (vaak 60% tot 70%) of valt de laptop plotseling uit bij 20-30%, dan is fysieke accuvervanging nodig.
4. Is de accugezondheid nog goed, controleer dan onder **Battery usage** en in `Instellingen > Systeem > Aan/uit en accu > Accugebruik` welke apps de meeste energie verbruiken.
5. Controleer de energiemodus onder `Instellingen > Systeem > Aan/uit en accu > Energiemodus` en zet deze op `Gebalanceerd` of `Beste energie-efficiëntie` voor accugebruik.
6. Voor een diepere energie-analyse van 60 seconden (als administrator) kun je aanvullend een energierapport genereren om fouten in drivers of USB-apparaten te vinden:

```cmd safe
powercfg /energy /output C:\Temp\energy-report.html
```

## Voorbeeld

Hieronder staat een verkorte weergave uit `battery-report.html` waarop duidelijke fysieke accuslijtage te zien is (gezondheid nog 54%).

```text output
INSTALLED BATTERIES
  NAME                 DELL 7FMXV12
  MANUFACTURER         BYD
  CHEMISTRY            LiP
  DESIGN CAPACITY      63.000 mWh
  FULL CHARGE CAPACITY 34.120 mWh
  CYCLE COUNT          612

BATTERY LIFE ESTIMATES
  At full charge       2:14:10  (Design capacity: 4:07:35)
```

## Veelvoorkomende fouten

- Direct een nieuwe accu bestellen zonder `battery-report.html` te controleren; bij een gezond batterijrapport lost een nieuwe accu een hoog CPU-verbruik door een vastgelopen browser-tabblad of Teams-call niet op.
- Verwarren van een bewust ingestelde oplaadlimiet (bijvoorbeeld maximaal 80% laden om de accu te sparen bij veel dockinggebruik) met een kapotte accu.
- Alleen de capaciteit in mWh lezen zonder naar `Recent usage` en `Battery life estimates` te kijken.
- Vergeten om bij een sterk opgezwollen accu (bol staande behuizing of touchpad) de laptop direct uit veiligheidsoverwegingen buiten gebruik te stellen.

## Controle achteraf

- Deel de bevindingen helder met de gebruiker (gezondheidspercentage en verwachte werktijd op accu).
- Sluit bij een aanvraag voor accuvervanging of garantie altijd `battery-report.html`, het serienummer van de laptop en het aankoop- of assetnummer bij in het ticket.

---
id: sd-win11-windows-security-beheerd-door-organisatie
title: Melding 'Sommige instellingen worden beheerd door uw organisatie' uitleggen en controleren
category: servicedesk
subcategory: Windows 11 en werkplek
description: Leg aan gebruikers uit waarom bepaalde Windows 11-instellingen uitgegrijsd zijn en controleer met gpresult, dsregcmd en Defender-commando's of het beleid klopt.
kind: concept
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Microsoft Intune, Group Policy]
tags: [beheerd door organisatie, Windows Security, Intune, GPO, gpresult, dsregcmd, Defender, beleid, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-win11-klembordgeschiedenis-knipprogramma, sd-win11-bitlocker-herstelsleutel-scherm-hulp, windows-update-fouten-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers schrikken soms van de gele of rode melding `Sommige instellingen worden beheerd door uw organisatie` in Windows-instellingen, Windows Update of Windows-beveiliging, of denken dat hun laptop gehackt is. Op een zakelijk beheerde Windows 11-werkplek is deze melding meestal juist normaal en gewenst. Met dit artikel leg je het helder uit en controleer je of het toegepaste beleid legitiem is.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding staat bij Windows Update, schermvergrendeling of Windows-beveiliging op zakelijke laptop | Standaard beveiligingsbeleid via Microsoft Intune (MDM) of Active Directory GPO | Leg uit dat dit normaal is voor een beheerde werkplek en sluit incident af |
| Melding blokkeert een noodzakelijke werkinstelling (bijv. Bluetooth of USB-opslag) | Streng beveiligingsbeleid zonder uitzondering voor deze gebruiker | Controleer of een officiële uitzonderingsaanvraag (change/service request) nodig is |
| Melding verschijnt onverwacht op een privélaptop | Gebruiker heeft zakelijk Microsoft 365-account toegevoegd en akkoord gegeven op apparaatbeheer | Controleer `Instellingen > Accounts > Toegang tot werk of school` |
| Windows-beveiliging toont uitgeschakelde onderdelen met organisatie-melding | Conflicterend beleid, andere antivirus of mogelijk kwaadaardige beleidswijziging | Controleer `Get-MpPreference` en escaleer bij afwijkingen direct naar 2e lijn / Security |

## Stappenplan

1. Luister eerst naar wat de gebruiker precies wilde aanpassen (bijvoorbeeld slaapstand, Windows Update pauzeren, antivirus of Bluetooth) en stel de gebruiker gerust dat de melding op een zakelijke laptop standaard is.
2. Controleer of het apparaat daadwerkelijk zakelijk is gekoppeld aan Active Directory, Microsoft Entra ID en/of Intune (MDM):

```cmd safe
dsregcmd /status
```

3. Controleer bij een Active Directory- of Hybrid-werkplek welke Groepsbeleidsobjecten (GPO's) op de computer en gebruiker actief zijn:

```cmd safe
gpresult /r
```

4. Gaat de melding specifiek over Windows-beveiliging (Microsoft Defender), controleer dan via PowerShell of realtime-beveiliging gewoon actief is en niet onbedoeld uitstaat:

```powershell safe
# Controleer basisstatus van Microsoft Defender (alleen-lezen)
Get-MpComputerStatus | Select-Object AntivirusEnabled, RealTimeProtectionEnabled, AntispywareEnabled, AMServiceEnabled
```

5. Voor Intune-beheerde apparaten kun je onder `Instellingen > Accounts > Toegang tot werk of school > [Organisatieaccount] > Info` bekijken welke beleidsgebieden door de organisatie worden beheerd en via `Geavanceerd diagnostisch rapport maken` een MDM-rapport opvragen voor de 2e lijn.
6. Wil de gebruiker een geblokkeerde instelling tóch aanpassen voor legitieme werkzaamheden, pas het beleid dan niet lokaal aan maar registreer een standaardaanvraag of wijzigingsverzoek met goedkeuring van de leidinggevende of security-officer.

## Voorbeeld

Hieronder zie je een normale uitvoer van `Get-MpComputerStatus` en relevante regels uit `dsregcmd /status` op een gezond beheerde werkplek.

```text output
AntivirusEnabled          : True
RealTimeProtectionEnabled : True
AntispywareEnabled        : True
AMServiceEnabled          : True

+----------------------------------------------------------------------+
| Device State                                                         |
+----------------------------------------------------------------------+
             AzureAdJoined : YES
          EnterpriseJoined : NO
              DomainJoined : NO
                    MDMUrl : https://enrollment.manage.microsoft.com/...
```

## Veelvoorkomende fouten

- Tegen de gebruiker zeggen dat de melding een fout is en proberen deze weg te halen via het lokale register; dit verzwakt de beveiliging en wordt bij de volgende Intune/GPO-sync teruggedraaid.
- Niet controleren of `RealTimeProtectionEnabled` echt op `True` staat wanneer een gebruiker de melding in Windows-beveiliging meldt.
- Vergeten te vragen of het om een zakelijke laptop of een privélaptop gaat (bij privélaptops kan het per ongeluk aanvinken van 'Mijn organisatie toestaan mijn apparaat te beheren' de oorzaak zijn).
- Geen verschil maken tussen een storing (incident) en een verzoek om beleidsuitzondering (aanvraag met goedkeuring).

## Controle achteraf

- Bevestig samen met de gebruiker dat de laptop veilig en normaal functioneert en dat de melding geen storing betekent.
- Registreer bij een gewenste uitzondering (zoals tijdelijke USB-toegang) een apart verzoek met onderbouwing, of escaleer direct naar Security als Defender-beveiliging onverwacht op `False` staat.
