---
id: sd-fin-dock-monitor-geen-signaal-stroom-reset
title: Externe monitor op USB-C dockingstation geeft Geen signaal oplossen
category: servicedesk
subcategory: Hardware en randapparatuur
description: Herstel beeld op een externe monitor achter een USB-C dockingstation door een volledige power-cycle uit te voeren en de juiste beeldingang te kiezen.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, USB-C, DisplayPort]
tags: [dockingstation, monitor, geen signaal, USB-C, power-cycle, DisplayPort, HDMI, beeldscherm, werkplek]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-dockingstation-opladen-verbinding-diagnosepad, servicedesk-dubbele-monitor-resolutie-volgorde-diagnosepad, sd-fin-laptop-lader-waarschuwing-te-laag-wattage]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker een laptop aansluit op een USB-C of Thunderbolt dockingstation en de externe monitor de melding `Geen signaal` (of `No Signal`) toont, is er zelden sprake van een defect scherm. Meestal hangt de beeldcontroller in het dockingstation vast, staat de monitor op de verkeerde ingang of ondersteunt de gebruikte USB-C-poort op de laptop geen beelduitvoer (*DisplayPort Alt Mode*). Met dit diagnosepad herstel je het beeld snel tijdens het eerste contact.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Monitor toont `Geen signaal`, maar muis en toetsenbord via dock werken wel | Vastgelopen video-handshake in het dockingstation of verkeerde ingang (HDMI/DP) op de monitor | Controleer de fysieke ingangskeuze op de monitor en voer een power-cycle van het dock uit |
| Laptop laadt op via dock, maar Windows ziet geen tweede scherm | Laptop is aangesloten op een USB-C-poort zonder DisplayPort Alt Mode of met een eenvoudige oplaadkabel | Controleer het poortsymbool (bliksem of DisplayPort-D) en gebruik de vaste kabel van het dock |
| Monitor blijft zwart terwijl Windows wel twee schermen toont in Beeldscherminstellingen | Beeldschermmodus staat op `Alleen pc-scherm` of grafische driver hangt | Druk op `Win + P` en kies `Uitbreiden`; herstart zo nodig de grafische driver met `Win + Ctrl + Shift + B` |
| Beeld knippert of valt weg zodra een tweede scherm wordt aangesloten | Onvoldoende bandbreedte of verouderde dock-firmware / videodriver | Test met één monitor rechtstreeks op HDMI/USB-C en controleer daarna drivers |

## Stappenplan

1. **Controleer de kabel en USB-C-poort op de laptop**: laat de gebruiker controleren of de USB-C-kabel van het dockingstation stevig vastzit in een USB-C-poort met Thunderbolt- of DisplayPort-ondersteuning.
2. **Controleer de projectiemodus in Windows**: druk op `Win + P` en kies `Uitbreiden` of `Dupliceren`. Ga daarna naar `Instellingen > Systeem > Beeldscherm` en klik op `Detecteren`.
3. **Controleer de ingangskeuze (*Input / Source*) op de monitor**: druk op de knop onder of achter op de monitor en stel de bron handmatig in op de gebruikte kabel (`DisplayPort 1`, `HDMI 1` of `USB-C`), in plaats van `Auto`.
4. **Voer een volledige power-cycle (stroom-reset) uit op het dockingstation**:
   - Koppel de USB-C-kabel los van de laptop.
   - Haal de stroomadapter van het dockingstation uit het stopcontact (of trek de voedingsstekker uit het dock).
   - Wacht minimaal 30 seconden zodat de interne condensatoren ontladen.
   - Sluit de voeding van het dockingstation weer aan, wacht 10 seconden en sluit daarna de USB-C-kabel weer aan op de laptop.
5. **Herstart de grafische driver zonder de laptop opnieuw op te starten**: druk op `Win + Ctrl + Shift + B`. Het scherm knippert kort en Windows geeft een pieptoon terwijl de videodriver opnieuw initialiseert.
6. **Controleer via PowerShell welke monitoren Windows herkent**:

```powershell safe
Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID |
    ForEach-Object {
        [PSCustomObject]@{
            Instance = $_.InstanceName
            Active   = $_.Active
        }
    }
```

## Voorbeeld

```text output
Ticketnummer : M2612-0411
Melder       : J. de Vries (Werkplek 2.14)
Melding      : Externe monitor op USB-C dock geeft 'Geen signaal', toetsenbord werkt wel.

Uitgevoerde stappen:
- Win + P gecontroleerd: stond op Uitbreiden, maar slechts 1 scherm zichtbaar in Windows.
- Monitor-input stond op HDMI 1 terwijl DisplayPort-kabel was aangesloten -> omgezet naar DP 1.
- Power-cycle uitgevoerd op USB-C dockingstation (30 sec stroomloos).
- Na heraansluiten direct beeld op beide schermen (1920x1080 @ 60 Hz).

Oplossing    : Vastgelopen dock-handshake en verkeerde monitorbron hersteld.
```

## Veelvoorkomende fouten

- Alleen de USB-C-kabel loshalen zonder het dockingstation echt 30 seconden stroomloos te maken, waardoor de vastgelopen videochip niet reset.
- Een reguliere USB-C-oplaadkabel (zoals van een telefoon) gebruiken tussen laptop en dock; deze kabels ondersteunen geen DisplayPort-videosignaal.
- Vergeten om de videokabel aan de achterkant van de monitor na te lopen; bij verstelbare monitorarmen schuift een DisplayPort- of HDMI-stekker vaak net een millimeter los.

## Controle achteraf

Controleer samen met de gebruiker in `Instellingen > Systeem > Beeldscherm` of de monitor de aanbevolen resolutie toont en of de muis soepel tussen laptopscherm en externe monitor beweegt. Werkt het beeld na de power-cycle nog steeds niet, test de monitor dan rechtstreeks op de laptop. Geeft de monitor direct op de laptop wel beeld, registreer dan het serienummer van het dockingstation in het ticket en zet de melding door naar Werkplekbeheer voor firmware-update of vervanging.

---
id: sd-fin-headset-teams-gehoord-maar-geen-geluid
title: Microfoon van headset werkt niet in Microsoft Teams terwijl geluid wel werkt
category: servicedesk
subcategory: Microsoft Teams
description: Los het probleem op waarbij een gebruiker collega's wel hoort in Teams maar zelf niet te verstaan is door het mute-lampje, Windows-invoer en Teams-instellingen te controleren.
kind: troubleshooting
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Teams, Windows 11, USB-audio]
tags: [headset, microfoon, Teams, mute, geen geluid, audio-invoer, privacy, vergadering, USB-headset]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-teams-vergaderruimte-beamer-geluid-diagnose, sd-fin-beamer-vergaderruimte-geluid-over-hdmi, sd-fin-dock-monitor-geen-signaal-stroom-reset]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de meest voorkomende meldingen op de servicedesk is een gebruiker die tijdens een Teams-vergadering iedereen goed kan horen, maar zelf niet te verstaan is. Omdat audio-uitvoer (luidspreker) en audio-invoer (microfoon) in Windows en Teams aparte apparaten en dempingsniveaus zijn, werkt de ene kant vaak wel terwijl de andere kant gedempt of verkeerd gekozen is.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Microfoonicoon in Teams is niet doorgestreept, maar niemand hoort de gebruiker | Fysieke mute-knop op de headsetkabel, microfoonarm omhooggeklapt of rood mute-lampje op de dongle | Laat de gebruiker het mute-lampje en de microfoonarm controleren en één keer op de fysieke mute-knop drukken |
| Teams toont `Uw microfoon is gedempt` of geeft geen geluidsbalk in testgesprek | Verkeerd invoerapparaat geselecteerd in Teams (bijv. webcam of monitor) of invoervolume staat op 0% | Kies de headset expliciet als microfoon in Teams en controleer het invoervolume in Windows |
| Microfoon werkt in geen enkele app (ook niet in Windows Geluidsrecorder) | Windows-privacytoegang voor microfoon staat uit voor bureaublad-apps | Schakel microfoontoegang in via `Instellingen > Privacy en beveiliging > Microfoon` |
| Microfoon valt weg na aansluiten via dockingstation of Bluetooth | Bluetooth-profiel staat op alleen `Stereo` (A2DP) in plaats van `Hands-Free`, of USB-poort op dock hapert | Sluit de USB-dongle/kabel rechtstreeks op de laptop aan en kies het juiste headsetprofiel |

## Stappenplan

1. **Controleer de fysieke mute op de headset**:
   - Vraag of er een rood lampje brandt op de bediening in de kabel, op de oorschelp of op de USB-dongle.
   - Controleer bij headsets met een opklapbare microfoonarm (*flip-to-mute*) of de arm ver genoeg naar beneden staat.
2. **Controleer de audio-instellingen in Microsoft Teams**:
   - Open Teams en ga naar de drie puntjes (`...`) > `Instellingen` > `Apparaten`.
   - Selecteer onder `Audio-apparaten` de aangesloten headset, en controleer expliciet of bij `Microfoon` de juiste headset staat (en niet `Interne microfoon` of een externe webcam).
   - Klik op `Een testgesprek voeren` om een korte opname terug te luisteren.
3. **Controleer het invoervolume en de dempstatus in Windows 11**:
   - Ga naar `Instellingen > Systeem > Geluid`.
   - Klik onder `Invoer` op de gebruikte headset en controleer of `Invoervolume` rond de 80%–100% staat en niet op gedempt staat.
   - Spreek een zin uit en kijk of de balk bij `Microfoon testen` uitslaat.
4. **Controleer de Windows-privacyrechten voor microfoon**:
   - Ga naar `Instellingen > Privacy en beveiliging > Microfoon`.
   - Zorg dat `Microfoontoegang`, `Apps toegang geven tot uw microfoon` en `Bureaublad-apps toegang geven tot uw microfoon` allemaal op `Aan` staan.
5. **Controleer via PowerShell of de audio-eindpunten actief zijn**:

```powershell safe
Get-PnpDevice -Class AudioEndpoint -Status OK |
    Select-Object FriendlyName, Status, InstanceId |
    Format-Table -AutoSize
```

## Voorbeeld

```text output
Ticketnummer : M2612-0418
Melder       : R. Bakker (Klantenservice)
Melding      : Hoort collega's wel in Teams-call, maar eigen microfoon geeft geen geluid.

Uitgevoerde controle:
- Teams > Instellingen > Apparaten: luidspreker stond op Jabra Evolve2 40, microfoon ook.
- Windows Geluid > Invoer: testbalk sloeg niet uit.
- Fysieke controle: op de USB-controller in de kabel brandde het rode mute-lampje.
- Na uitschakelen fysieke mute sloeg de testbalk direct uit; Teams-testgesprek helder verstaanbaar.

Oplossing    : Hardware-mute op headsetkabel uitgeschakeld en geverifieerd met Teams-testgesprek.
```

## Veelvoorkomende fouten

- Direct Microsoft Teams herinstalleren of de cache legen voordat de fysieke mute-knop en Windows-invoerinstellingen zijn gecontroleerd.
- Vergeten dat sommige headsets zowel een knop op de kabel als een omhoogklapbare microfoonarm hebben die de microfoon op hardwareniveau dempen, zonder dat Teams een doorgestreept icoon toont.
- Een Bluetooth-headset koppelen zonder de bijgeleverde USB-dongle, waardoor Windows soms schakelt tussen `Stereo` (alleen luisteren) en `Hands-Free` (bellen) en de microfoon wegvalt.

## Controle achteraf

Laat de gebruiker altijd een kort `Testgesprek` in Microsoft Teams uitvoeren of bel kort terug via Teams om te bevestigen dat zowel de inkomende als uitgaande spraak helder en zonder ruis werkt. Noteer merk en model van de headset in het ticket. Blijft de microfoon ook op een andere USB-poort en op een tweede laptop stil, dan is de headset defect en schakel je over naar hardwarevervanging.

---
id: sd-fin-laptop-toetsenbord-vreemde-tekens-fn
title: Laptop typt cijfers in plaats van letters of verkeerde leestekens oplossen
category: servicedesk
subcategory: Windows 11 en werkplek
description: Herstel onjuiste tekens op een laptoptoetsenbord door NumLock, Fn-Lock en de Windows-toetsenbordindeling (VS-Internationaal) correct in te stellen.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Toetsenbordindeling, Hardware]
tags: [toetsenbord, NumLock, Fn-toets, vreemde tekens, apenstaartje, toetsenbordindeling, VS-Internationaal, taalinstelling, laptop]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-fin-dock-monitor-geen-signaal-stroom-reset, sd-fin-rdp-dubbel-scherm-werkt-niet, servicedesk-wachtwoord-verlopen-thuiswerk-vpn-kip-ei]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers bellen regelmatig in paniek omdat hun laptop ineens cijfers typt bij letters zoals `U`, `I`, `O`, `J`, `K`, `L`, of omdat tekens zoals `@`, `"` en `'` op de verkeerde plek zitten. Dit leidt vaak direct tot mislukte aanmeldpogingen bij wachtwoorden. In bijna alle gevallen is er geen hardwaredefect, maar is per ongeluk `NumLock` of een andere Windows-toetsenbordindeling geactiveerd.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Letters `U/I/O/J/K/L` typen cijfers (`4/5/6/1/2/3`) | Ingebouwde `NumLock` (Fn + NumLk) staat aan op een laptop zonder apart numeriek blok | Schakel `NumLock` uit met `Fn + NumLk` (of via het Schermtoetsenbord) |
| `@` en `"` zijn omgewisseld of `\` verschijnt op een andere plek | Windows staat op `Nederlands (Nederland)` of `Engels (VK)` in plaats van `Verenigde Staten (internationaal)` | Druk op `Win + Spatiebalk` en kies `VS-Internationaal` |
| Functietoetsen `F1–F12` passen helderheid/volume aan in plaats van functies in applicaties | `Fn-Lock` staat actief of de standaard BIOS-instelling voor actietoetsen staat aan | Schakel `Fn-Lock` om met `Fn + Esc` (kijk naar het sloticoontje op `Esc`) |
| Aanhalingstekens verschijnen pas na de volgende toets en vormen `ë` of `é` | `VS-Internationaal` werkt met dode toetsen (*dead keys*) | Leg uit dat een spatie na `"` of `'` een los leesteken typt, of kies `VS` zonder dode toetsen als gewenst |

## Stappenplan

1. **Controleer eerst het exacte symptoom in Kladblok**: laat de gebruiker in een leeg tekstveld (niet in een wachtwoordveld) typen om te zien of letters cijfers worden, of dat leestekens verspringen.
2. **Herstel de toetsenbordindeling in Windows 11**:
   - Druk op `Win + Spatiebalk` (of klik rechtsonder op de taakbalk op de taalindicator zoals `NLD` / `ENG`).
   - Selecteer `Verenigde Staten (internationaal)` (de standaardindeling op bijna alle zakelijke laptops in Nederland).
   - Verwijder overbodige toetsenbordindelingen via `Instellingen > Tijd en taal > Taal en regio > ... > Taalopties > Geïnstalleerde toetsenborden` om herhaling door per ongeluk drukken op `Win + Spatiebalk` of `Ctrl + Shift` te voorkomen.
3. **Schakel ingebouwde NumLock uit**:
   - Zoek de toets `NumLk` of `NmLk` op het laptoptoetsenbord en druk op `Fn + NumLk`.
   - Heeft de laptop geen zichtbare `NumLk`-toets? Open het Schermtoetsenbord (`Win + R` > typ `osk` > Enter), klik op `Opties`, vink `Numeriek toetsenblok inschakelen` aan en klik op `NumLock` om deze uit te zetten.
4. **Controleer de ingestelde toetsenbordtalen via PowerShell**:

```powershell safe
Get-WinUserLanguageList |
    Select-Object LanguageTag, Autonym, InputMethodTips |
    Format-List
```

5. **Controleer of een extern toetsenbord hetzelfde gedrag vertoont**: als een los USB-toetsenbord wel normaal typt en één specifieke rij toetsen op de laptop niets doet of dubbele tekens blijft geven, test dan het toetsenbord buiten Windows (bijvoorbeeld in het BIOS-zoekveld) om een fysiek defect uit te sluiten.

## Voorbeeld

```text output
Ticketnummer : M2612-0425
Melder       : M. Vermeer (HR)
Melding      : Kan niet inloggen op webportaal, @-teken geeft een aanhalingsteken.

Uitgevoerde controle:
- In Kladblok getest: Shift+2 gaf " in plaats van @.
- Taalbalk rechtsonder toonde 'ENG (UK)' in plaats van 'VS-Internationaal'.
- Via Win + Spatiebalk teruggezet naar 'Nederlands (Nederland) - Verenigde Staten (internationaal)'.
- Ongebruikte indeling 'Engels (Verenigd Koninkrijk)' verwijderd uit taalopties.

Oplossing    : Toetsenbordindeling hersteld naar VS-Internationaal; aanmelden lukt weer.
```

## Veelvoorkomende fouten

- Een wachtwoordreset uitvoeren terwijl de gebruiker door een verkeerde toetsenbordindeling of actieve NumLock simpelweg andere tekens intypt dan gedacht.
- Alleen tijdelijk wisselen met `Win + Spatiebalk` zonder de ongewenste toetsenbordindeling te verwijderen, waardoor het probleem de volgende dag terugkomt.
- Bij een externe monitor of RDP-sessie vergeten dat de toetsenbordindeling ook binnen de externe sessie (bijvoorbeeld op de terminalserver) afwijkend kan staan.

## Controle achteraf

Laat de gebruiker in Kladblok de tekens `@`, `"`, `'`, `/`, `\`, `u`, `i`, `o` testen en bevestigen dat ze overeenkomen met de opdruk op de toetsen. Verifieer daarna dat inloggen op het domein of de webapplicatie zonder fouten lukt en sluit het ticket af met een korte tip over `Win + Spatiebalk`.

---
id: sd-fin-printer-offline-status-herstellen
title: Netwerkprinter met status Offline herstellen via SNMP en wachtrij
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los een netwerkprinter op die in Windows op Offline staat terwijl de printer aanstaat door bereikbaarheid, afdrukwachtrij en SNMP-statuscontrole te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, Print Spooler, TCP/IP]
tags: [printer, offline, netwerkprinter, SNMP, Print Spooler, wachtrij, TCP/IP-poort, afdrukken, printserver]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-netwerkprinter-wachtrij-vastgelopen-oplossen, sd-fin-vpn-verbonden-maar-interne-site-onbereikbaar, sd-fin-wifi-wachtwoord-gewijzigd-verbindt-niet]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerkprinter die fysiek aanstaat en een geldig IP-adres heeft, kan in Windows toch de status `Offline` tonen waardoor geen enkele printopdracht doorkomt. Dit gebeurt vaak na een korte netwerkonderbreking, een IP-wijziging, een vastgelopen opdracht of een mislukte SNMP-statuscontrole op de TCP/IP-poort. Met dit stappenplan stel je snel vast of het probleem op de werkplek, de printserver of de printer zelf zit.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Printer staat op `Offline` bij één gebruiker, collega's kunnen wel printen | Optie `Printer offline gebruiken` staat aangevinkt of lokale Print Spooler / WSD-poort hangt | Vink `Printer offline gebruiken` uit en herstart de lokale `Print Spooler` |
| Printer is wel bereikbaar via ping/webinterface, maar Windows blijft `Offline` melden | `SNMP-status ingeschakeld` op de Standaard TCP/IP-poort krijgt geen antwoord van de printer | Schakel `SNMP-status ingeschakeld` uit in de poortconfiguratie (indien lokaal gekoppeld) |
| Printer staat bij alle gebruikers op `Offline` en reageert niet op ping | Netwerkkabel los, switchpoort down, printer hangt of printer heeft een ander DHCP-IP gekregen | Controleer fysieke aansluiting en IP-adres op het printerdisplay; meld bij Netwerk/Printbeheer |
| Printer werkt op kantoor wel, maar via VPN/Wi-Fi niet | Werkplek zit op gastnetwerk of VPN-route naar het printer-VLAN ontbreekt | Controleer het actieve Wi-Fi-profiel en test netwerkbereikbaarheid naar het printer-IP |

## Stappenplan

1. **Bepaal de omvang (één gebruiker of hele afdeling)**: vraag of collega's op dezelfde printer wel kunnen afdrukken. Bij een gedeelde printserver voorkomt dit onnodig sleutelen op een individuele laptop.
2. **Controleer bereikbaarheid en printerstatus via PowerShell**:

```powershell safe
Get-Printer | Select-Object Name, PrinterStatus, PortName, Shared | Format-Table -AutoSize
Test-NetConnection -ComputerName 10.20.30.45 -Port 9100
```

3. **Controleer of `Printer offline gebruiken` actief staat**:
   - Open `Configuratiescherm > Apparaten en printers` (of in Windows 11 `Instellingen > Bluetooth en apparaten > Printers en scanners > [Printer] > Wachtrij openen`).
   - Klik in het klassieke wachtrijvenster op het menu `Printer` en controleer dat `Printer offline gebruiken` en `Afdrukken onderbreken` **niet** zijn aangevinkt.
   - Annuleer eventuele vastgelopen opdrachten met status `Wordt verwijderd` of `Fout`.
4. **Controleer de TCP/IP-poort en SNMP-status (bij directe IP-printers)**:
   - Open `Printereigenschappen > tabblad Poorten > Poort configureren`.
   - Controleer of het IP-adres overeenkomt met het actuele IP-adres op het scherm van de printer (en vervang zo nodig een onstabiele WSD-poort door een `Standard TCP/IP Port`).
   - Haal het vinkje weg bij `SNMP-status ingeschakeld` als de printer wel via poort 9100 reageert maar Windows de printer als `Offline` markeert.
5. **Herstart de Print Spooler-service (met beheerrechten)**:

```powershell admin
Restart-Service -Name Spooler
Get-Service -Name Spooler
```

## Voorbeeld

```text output
Ticketnummer : M2612-0432
Melder       : P. Janssen (Logistiek)
Melding      : Netwerkprinter PRN-LOG-02 staat op Offline, display printer geeft 'Gereed'.

Uitgevoerde controle:
- Test-NetConnection 10.20.30.45 -Port 9100 -> TcpTestSucceeded : True.
- Collega's via printserver printten zonder probleem; melder had directe TCP/IP-poort.
- In Printereigenschappen > Poorten > Poort configureren stond 'SNMP-status ingeschakeld' aan.
- Vinkje bij SNMP-status verwijderd en Print Spooler herstart.
- Status sprong direct naar 'Gereed'; testpagina succesvol afgedrukt.

Oplossing    : SNMP-statuscontrole op lokale TCP/IP-poort uitgeschakeld en spooler herstart.
```

## Veelvoorkomende fouten

- Een vastgelopen printopdracht negeren en steeds opnieuw op `Afdrukken` klikken, waardoor de wachtrij volloopt en direct na herstel tientallen dubbele pagina's uit de printer komen.
- Een netwerkprinter opnieuw toevoegen via automatische detectie (WSD-poort), terwijl WSD-poorten veel vaker op `Offline` springen dan een vaste `Standard TCP/IP Port` of printserver-wachtrij.
- Vergeten te controleren of de laptop op het zakelijke netwerk zit in plaats van het gast-Wi-Fi.

## Controle achteraf

Druk via `Printereigenschappen > Testpagina afdrukken` één testpagina af en laat de gebruiker bevestigen dat deze fysiek uit de juiste lade komt. Blijft `Test-NetConnection` op poort 9100 falen of zijn meerdere gebruikers getroffen via een printserver, escaleer het ticket dan naar de 2e lijn (Werkplek- of Netwerkbeheer) met het printernummer, IP-adres en de testuitvoer.

---
id: sd-fin-wifi-wachtwoord-gewijzigd-verbindt-niet
title: Laptop verbindt niet met bedrijfs-Wi-Fi na wachtwoordwijziging
category: servicedesk
subcategory: Netwerkstoringen
description: Herstel een mislukte 802.1X bedrijfs-Wi-Fi-verbinding na een domeinwachtwoordwijziging door opgeslagen inloggegevens te verversen en accountvergrendeling te voorkomen.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, Wi-Fi 802.1X, Active Directory]
tags: [Wi-Fi, wachtwoordwijziging, 802.1X, bedrijfsnetwerk, accountvergrendeling, opgeslagen profiel, aanmelden, netwerkprofiel]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-wachtwoord-verlopen-thuiswerk-vpn-kip-ei, sd-fin-vpn-verbonden-maar-interne-site-onbereikbaar, sd-fin-printer-offline-status-herstellen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een organisatie gebruikmaakt van zakelijke Wi-Fi met gebruikersnaam en wachtwoord (WPA2/WPA3-Enterprise met 802.1X / PEAP), stopt de Wi-Fi-verbinding vaak direct nadat een medewerker het domein- of Microsoft 365-wachtwoord heeft gewijzigd. Windows blijft op de achtergrond proberen te verbinden met het oude, opgeslagen wachtwoord. Dat veroorzaakt niet alleen `Kan geen verbinding maken met dit netwerk`, maar leidt vaak ook binnen enkele minuten tot een vergrendeld AD-account (*account lockout*).

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Wi-Fi blijft op `Verbinden...` staan en meldt daarna `Kan geen verbinding maken` | Oude 802.1X-inloggegevens staan gecachet in het Wi-Fi-profiel | Laat Windows het Wi-Fi-netwerk vergeten (of herverbind met nieuw wachtwoord) |
| Gebruiker wordt direct na inloggen weer vergrendeld in Active Directory | Laptop of smartphone probeert op de achtergrond met het oude Wi-Fi-wachtwoord te authenticeren | Schakel Wi-Fi op mobiel en laptop tijdelijk uit, ontgrendel het account en voer overal het nieuwe wachtwoord in |
| Nieuwe wachtwoord werkt wel in de browser, maar laptop meldt nog aan met oude wachtwoord | Windows-aanmeldsessie is nog niet gesynchroniseerd met het nieuwe domeinwachtwoord | Verbind tijdelijk via netwerkkabel of VPN en vergrendel/ontgrendel Windows (`Win + L`) met het nieuwe wachtwoord |
| Netwerk vraagt niet om een wachtwoord, maar weigert direct toegang | Beheerd Wi-Fi-profiel via GPO/Intune gebruikt Windows-aanmeldgegevens die nog niet bijgewerkt zijn | Herstart de laptop op een bekabelde aansluiting of kies `Andere aanmeldingsgegevens gebruiken` |

## Stappenplan

1. **Controleer eerst of het gebruikersaccount vergrendeld is**: kijk in Active Directory / Entra ID of het account een *lockout* heeft. Ontgrendel het account pas nadat je op de laptop (en eventueel smartphone) voorkomt dat het oude wachtwoord opnieuw wordt verstuurd.
2. **Controleer de opgeslagen Wi-Fi-profielen op de laptop**:

```cmd safe
netsh wlan show profiles
```

3. **Vergeet het zakelijke Wi-Fi-profiel en verbind opnieuw** (als het profiel niet via Intune/GPO geblokkeerd is):
   - Ga naar `Instellingen > Netwerk en internet > Wi-Fi > Bekende netwerken beheren`.
   - Klik naast het bedrijfsnetwerk op `Vergeten`.
   - Klik rechtsonder op het netwerkicoon, selecteer het bedrijfs-Wi-Fi en klik op `Verbinding maken`.
   - Voer de gebruikersnaam (meestal `gebruikersnaam@bedrijf.nl` of `DOMEIN\gebruikersnaam`) en het **nieuwe** wachtwoord in en accepteer indien gevraagd het verwachte bedrijfscertificaat.
4. **Als het Wi-Fi-profiel via GPO/Intune wordt beheerd (knop `Vergeten` ontbreekt)**:
   - Sluit de laptop kort aan op een bedrade netwerkaansluiting op kantoor (of gebruik tijdelijk een hotspot + VPN).
   - Druk op `Win + L` om het scherm te vergrendelen en meld opnieuw aan met het **nieuwe** wachtwoord, zodat Windows het gecachete aanmeldtoken bijwerkt.
   - Koppel de kabel los en schakel Wi-Fi opnieuw in; 802.1X gebruikt nu het actuele Windows-wachtwoord.
5. **Controleer Windows Referentiebeheer (*Credential Manager*)**: open `Configuratiescherm > Referentiebeheer > Windows-referenties` en verwijder eventuele verouderde opgeslagen wachtwoorden voor netwerkschijven of zakelijke bronnen.

## Voorbeeld

```text output
Ticketnummer : M2612-0440
Melder       : L. Smits (Verkoop)
Melding      : Direct na wachtwoordwijziging geen verbinding meer met Corp-WiFi en account geblokkeerd.

Uitgevoerde controle:
- In Active Directory bleek account 'lsmits' vergrendeld door foutieve aanmeldpogingen via RADIUS.
- Wi-Fi op werktelefoon en laptop eerst op Vliegtuigstand gezet; daarna account ontgrendeld.
- Op laptop via Instellingen > Wi-Fi > Bekende netwerken beheren het profiel 'Corp-WiFi' vergeten.
- Opnieuw verbonden met Corp-WiFi met nieuw wachtwoord; verbinding direct actief.
- Op telefoon hetzelfde netwerk vergeten en opnieuw verbonden.

Oplossing    : Gecachete 802.1X-gegevens ververst op laptop en mobiel; geen nieuwe lockouts.
```

## Veelvoorkomende fouten

- Het AD-account ontgrendelen zonder eerst Wi-Fi op de smartphone van de gebruiker aan te passen, waardoor het account na twee minuten opnieuw blokkeert.
- De optie `Vergeten` zoeken bij een via Intune/GPO uitgerold Wi-Fi-profiel zonder eerst te testen of vergrendelen/ontgrendelen (`Win + L`) via een netwerkkabel het probleem oplost.
- De gebruiker een onbekend RADIUS-certificaat klakkeloos laten accepteren zonder te controleren of het de juiste bedrijfs-Wi-Fi (SSID) betreft.

## Controle achteraf

Controleer met `ipconfig` of de laptop een geldig zakelijk IP-adres heeft ontvangen en test toegang tot zowel internet als een interne bron (intranet of gedeelde map). Wacht een paar minuten en controleer in Active Directory dat er geen nieuwe foutieve aanmeldpogingen meer binnenkomen.

---
id: sd-fin-rdp-dubbel-scherm-werkt-niet
title: Remote Desktop (RDP) openen op twee beeldschermen in plaats van één
category: servicedesk
subcategory: Windows 11 en werkplek
description: Stel Extern bureaublad (RDP) correct in om alle beeldschermen te gebruiken en herstel schaling- of vensterinstellingen wanneer RDP op één scherm opent.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Remote Desktop, Windows 11, RDP]
tags: [RDP, Extern bureaublad, dubbel scherm, meerdere beeldschermen, mstsc, multimon, thuiswerken, resolutie]
wp: [B1-K1-W2, B1-K1-W3]
related: [remote-desktop-rdp-problemen-diagnosepad, servicedesk-dubbele-monitor-resolutie-volgorde-diagnosepad, sd-fin-dock-monitor-geen-signaal-stroom-reset]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Thuiswerkers en flexwerkers met twee monitoren merken vaak dat hun Remote Desktop-sessie (`mstsc.exe`) slechts op één scherm opent, terwijl ze op kantoor gewend zijn over twee schermen te werken. Standaard start Extern bureaublad op één monitor, tenzij de optie `Al mijn beeldschermen voor de externe sessie gebruiken` expliciet is aangevinkt en opgeslagen in het `.rdp`-bestand.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| RDP opent op volledig scherm, maar slechts op één van de twee monitoren | Optie `Al mijn beeldschermen voor de externe sessie gebruiken` staat uit in `mstsc` | Vink de optie aan op tabblad `Weergave` en sla de verbinding op |
| Optie staat aangevinkt, maar RDP opent toch in een klein venster op één scherm | RDP-sessie staat niet op volledig scherm of schuifregelaar staat lager dan `Groot (Volledig scherm)` | Zet de weergaveschuifregelaar helemaal naar rechts (`Volledig scherm`) en start opnieuw |
| Opgeslagen snelkoppeling (`.rdp`-bestand) negeert de wijziging elke keer opnieuw | Wijziging is niet opgeslagen in het `.rdp`-bestand of het bestand is alleen-lezen | Klik met rechts op het `.rdp`-bestand > `Bewerken`, pas aan en klik op `Opslaan` |
| Tweede scherm blijft zwart of tekst is extreem groot/klein in RDP | Sterk afwijkende Windows-schaling (bijv. 150% op laptop en 100% op monitor) | Pas schaling gelijkmatig aan of meld af en opnieuw aan in de externe sessie |

## Stappenplan

1. **Open de instellingen van Verbinding met extern bureaublad**:
   - Gebruikt de medewerker een eigen `.rdp`-snelkoppeling op het bureaublad? Klik met de **rechtermuisknop** op het `.rdp`-bestand en kies `Bewerken`.
   - Start de medewerker `Verbinding met extern bureaublad` vanuit het Startmenu? Klik dan linksonder op `Opties weergeven`.
2. **Schakel meerdere beeldschermen in**:
   - Ga naar het tabblad `Weergave`.
   - Zet de schuifregelaar bij `Beeldschermconfiguratie` helemaal naar rechts op `Groot (Volledig scherm)`.
   - Vink het vakje `Al mijn beeldschermen voor de externe sessie gebruiken` aan.
3. **Sla de instelling blijvend op**:
   - Ga terug naar het tabblad `Algemeen` en klik op `Opslaan` (of `Opslaan als` als de gebruiker een nieuwe snelkoppeling wil bewaren).
4. **Start RDP desgewenst direct vanuit de opdrachtregel met meerdere schermen**:

```cmd safe
mstsc /multimon
```

5. **Controleer de tekstregel in een bestaand `.rdp`-bestand** (bij een opgeslagen bestand dat blijft terugvallen): open het bestand met Kladblok en controleer of `use multimon:i:1` aanwezig is.

```powershell safe
Select-String -Path "$env:USERPROFILE\Desktop\*.rdp" -Pattern "use multimon|screen mode id"
```

6. **Verbind opnieuw** en controleer of de blauwe RDP-verbindingsbalk bovenin het scherm zichtbaar is en de externe taakbalk op beide monitoren verschijnt.

## Voorbeeld

```text output
Ticketnummer : M2612-0451
Melder       : K. de Groot (Administratie)
Melding      : Thuiswerk-RDP opent maar op 1 van de 2 beeldschermen.

Uitgevoerde stappen:
- Rechtsklik op snelkoppeling 'Werkplek-RDP.rdp' op bureaublad > Bewerken.
- Tabblad Weergave: schuifregelaar stond op 1920x1080 en 'Al mijn beeldschermen gebruiken' stond uit.
- Schuifregelaar op Volledig scherm gezet en vinkje bij 'Al mijn beeldschermen gebruiken' aangezet.
- Op tabblad Algemeen op 'Opslaan' geklikt en opnieuw verbonden.
- Externe sessie opent nu over beide monitoren met correcte resolutie.

Oplossing    : Multimonitor-optie ingeschakeld en opgeslagen in het RDP-profiel.
```

## Veelvoorkomende fouten

- Direct op `Verbinding maken` klikken na het aanvinken van de optie zonder eerst op tabblad `Algemeen` op `Opslaan` te klikken; de volgende dag start de snelkoppeling dan weer op één scherm.
- Vergeten dat Windows-lokaal eerst op `Uitbreiden` (`Win + P`) moet staan; als Windows zelf op `Dupliceren` staat, ziet RDP maar één logisch beeldscherm.
- Proberen om drie monitoren te gebruiken terwijl de gebruiker er maar twee voor RDP wil inzetten; daarvoor is een specifieke `selectedmonitors`-instelling in het `.rdp`-bestand nodig (2e-lijnsmaatwerk).

## Controle achteraf

Laat de gebruiker een applicatievenster binnen de RDP-sessie van het ene naar het andere scherm slepen en een keer volledig afmelden en opnieuw opstarten via de snelkoppeling. Bevestig dat de instelling behouden blijft en sluit het ticket af.

---
id: sd-fin-quick-assist-uac-zwart-scherm
title: Zwart scherm bij UAC-wachtwoordprompt in Quick Assist of Teams oplossen
category: servicedesk
subcategory: Communicatie en proces
description: Leg aan gebruikers uit waarom een beheerdersprompt zwart wordt tijdens Quick Assist of Teams-schermbeheer en pas de juiste veilige werkwijze toe.
kind: concept
platform: Windows 11
difficulty: beginner
tech: [Quick Assist, Microsoft Teams, Windows UAC]
tags: [Quick Assist, Teams, schermbeheer, zwart scherm, UAC, Secure Desktop, remote support, beheerrechten, beveiliging]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-remote-support-sessie-veilig-begeleiden, remote-desktop-rdp-problemen-diagnosepad, sd-fin-rdp-dubbel-scherm-werkt-niet]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een remote-supportsessie via Microsoft Teams of Quick Assist (Snelle hulp) ziet de servicedeskmedewerker plotseling een zwart scherm of een bevroren beeld zodra een installatie of systeeminstelling om beheerrechten (*Gebruikersaccountbeheer* / UAC) vraagt. Dit is geen storing, maar een ingebouwde Windows-beveiligingsfunctie genaamd *Secure Desktop*. Dit artikel legt uit hoe je dit helder communiceert naar de gebruiker en welke veilige opties je als servicedesk hebt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Scherm van medewerker wordt zwart of toont pauze-icoon tijdens installatie; gebruiker ziet wel een ja/nee- of wachtwoordvenster | Windows schakelt bij UAC over naar de *Secure Desktop*, die schermdeling blokkeert tegen misbruik | Leg de gebruiker rustig uit dat dit normale beveiliging is en kies de afgesproken beheerroute |
| In Teams-schermbeheer kan de medewerker niets aanklikken in een UAC-venster | Teams draait in gebruikerscontext en heeft nooit toegang tot de *Secure Desktop* | Gebruik voor beheertaken een goedgekeurde remote-supporttool met service-rechten (bijv. Intune Remote Help of TeamViewer-service) |
| In Quick Assist blijft het beeld zwart of gepauzeerd bij UAC | Quick Assist blokkeert UAC-interactie op de *Secure Desktop* tenzij organisatiebeleid anders is ingericht | Schakel over naar de bedrijfs-supporttool of begeleid de gebruiker bij een standaardactie zonder admin-wachtwoord |
| Gebruiker vraagt of de medewerker het beheerderswachtwoord kan voorlezen | Gebruiker wil helpen door zelf het wachtwoord in te typen | **Nooit doen**: deel nooit beheerderswachtwoorden met eindgebruikers |

## Stappenplan

1. **Stel de gebruiker direct gerust**: zeg tijdens het gesprek expliciet dat het scherm bij jou zwart is geworden vanwege de Windows-beveiliging (*Secure Desktop*), en dat de laptop niet is vastgelopen.
2. **Controleer welke actie nodig is**:
   - **Geen beheerrechten nodig (alleen standaardgebruikersactie)**: vraag de gebruiker het venster te sluiten (`Annuleren`) en gebruik het standaardpad zonder verhoogde rechten (bijvoorbeeld installeren via *Bedrijfsportal* / *Software Center* in plaats van een losse `.exe`).
   - **Wel beheerrechten nodig**: schakel over naar de door de organisatie goedgekeurde remote-beheertool die als Windows-service draait (zoals Intune Remote Help, BeyondTrust of een beheerde TeamViewer-host), waarmee UAC-prompts wel veilig bediend kunnen worden.
3. **Gebruik een duidelijke standaardtekst voor de gebruiker**:

```text safe
"U ziet nu waarschijnlijk een Windows-beveiligingsvenster op uw scherm, terwijl mijn beeld even zwart of gepauzeerd is. Dat is een normale beveiliging van Windows zodat niemand ongemerkt beheeracties kan uitvoeren via schermdeling. Ik start nu onze beveiligde beheerverbinding (of we gebruiken de Bedrijfsportal), zodat ik dit veilig voor u kan afronden zonder dat u zelf iets hoeft in te voeren."
```

4. **Controleer als beheerder het huidige UAC-gedrag alleen ter diagnose (nooit zomaar uitschakelen)**:

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "PromptOnSecureDesktop", "ConsentPromptBehaviorUser" |
    Select-Object PromptOnSecureDesktop, ConsentPromptBehaviorUser
```

## Voorbeeld

```text output
Ticketnummer : M2612-0459
Melder       : H. Vermeulen (Projectbeheer)
Melding      : Printerdriver installeren tijdens Teams-schermdeling gaf zwart scherm bij medewerker.

Uitgevoerde actie:
- Aan gebruiker uitgelegd dat Teams-schermdeling de Windows UAC-prompt om veiligheidsredenen afschermt.
- Teams-schermdeling beeindigd en sessie gestart via goedgekeurde remote-beheertool met service-rechten.
- Printerdriver succesvol geinstalleerd met eigen beheeraccount (geen wachtwoord gedeeld met gebruiker).
- Sessie netjes afgesloten na verificatie door gebruiker.

Oplossing    : Driver geinstalleerd via geschikte remote-beheertool; beveiligingsrichtlijnen gevolgd.
```

## Veelvoorkomende fouten

- Het wachtwoord van een beheeraccount telefonisch of via de chat aan de eindgebruiker doorgeven zodat die het zelf kan intypen (ernstige schending van informatiebeveiliging).
- De *Secure Desktop* of UAC op de werkplek uitschakelen om Quick Assist makkelijker te laten werken; dit verlaagt de beveiliging van de hele werkplek.
- De gebruiker minutenlang in stilte laten wachten terwijl je naar een zwart scherm staart, waardoor de gebruiker denkt dat de verbinding verbroken is.

## Controle achteraf

Controleer na het afronden van de beheeractie dat je niet bent ingelogd gebleven met een beheeraccount in een open venster of opdrachtprompt op de werkplek van de gebruiker. Sluit de remote-sessie netjes af en noteer in het ticket welke tool is gebruikt en dat de actie met toestemming van de gebruiker is uitgevoerd.

---
id: sd-fin-vpn-verbonden-maar-interne-site-onbereikbaar
title: VPN is verbonden maar intranet of netwerkschijf reageert niet
category: servicedesk
subcategory: Netwerkstoringen
description: Diagnoseer een actieve VPN-verbinding waarbij interne sites of netwerkschijven onbereikbaar zijn door IP-configuratie, DNS-suffix en routering te controleren.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [VPN, DNS, Windows 11]
tags: [VPN, intranet, netwerkschijf, DNS-suffix, route, split-tunneling, ipconfig, nslookup, thuiswerken]
wp: [B1-K1-W2, B1-K3-W2]
related: [vpn-problemen-diagnosepad, servicedesk-wachtwoord-verlopen-thuiswerk-vpn-kip-ei, sd-fin-wifi-wachtwoord-gewijzigd-verbindt-niet]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat de VPN-client netjes op `Verbonden` staat en dat normale websites zoals `nos.nl` of `microsoft.com` prima laden, maar dat het bedrijfsintranet, een interne webapplicatie of de gedeelde netwerkschijf (`\\fs01\...`) niet bereikbaar is. Dit wijst vrijwel altijd op een probleem met de interne DNS-naamomzetting, een ontbrekende DNS-suffix, een verouderde DNS-cache of een verkeerde route (of IP-conflict met het thuisnetwerk).

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Intranet op korte naam (`http://intranet`) werkt niet, maar op FQDN (`http://intranet.bedrijf.local`) of IP-adres wel | Interne DNS-suffix ontbreekt op de VPN-adapter of lokale DNS-cache is verouderd | Leeg de DNS-cache (`ipconfig /flushdns`) en test naamomzetting met `Resolve-DnsName` |
| Zowel naam als IP-adres van interne server reageren niet, internet werkt wel | Split-tunnel route naar het bedrijfs-subnet ontbreekt, of thuisrouter gebruikt hetzelfde IP-subnet (bijv. `192.168.1.x`) | Controleer de routetabel en vergelijk thuis-IP met VPN-IP en doel-IP |
| Netwerkschijf toont rood kruis na verbinden met VPN | Windows-verkenner heeft de verbinding nog niet hersteld of oude aanmeldgegevens staan vast | Open de schijf eenmalig of test toegang via UNC-pad (`\\fileserver\share`) |
| `Resolve-DnsName` gebruikt de publieke DNS van de thuisprovider in plaats van de bedrijfs-DNS | VPN-adapter heeft geen juiste DNS-server gekregen of IPv6 op thuisnetwerk gaat voor | Controleer `ipconfig /all` op de VPN-adapter en herverbind de VPN |

## Stappenplan

1. **Controleer de IP- en DNS-gegevens van de VPN-adapter**:

```cmd safe
ipconfig /all
```

Let op de VPN-adapter: controleer of er een geldig zakelijk IP-adres, een interne DNS-server en een `Verbindingsspecifiek DNS-achtervoegsel` zichtbaar zijn.

2. **Leeg de lokale DNS-cache en test naamomzetting versus IP-bereikbaarheid**:

```powershell safe
Clear-DnsClientCache
Resolve-DnsName intranet.bedrijf.local
Test-NetConnection -ComputerName 10.10.5.20 -Port 443
```

- Werkt `Test-NetConnection` op IP-adres wel, maar `Resolve-DnsName` niet? Dan is het een **DNS-probleem**.
- Werkt ook het IP-adres niet? Controleer dan de routering in stap 3.

3. **Controleer de routetabel en mogelijke IP-subnetconflicten met het thuisnetwerk**:

```powershell safe
Get-NetRoute -AddressFamily IPv4 |
    Where-Object { $_.DestinationPrefix -like "10.*" -or $_.DestinationPrefix -like "172.*" -or $_.DestinationPrefix -like "192.168.*" } |
    Select-Object DestinationPrefix, NextHop, InterfaceAlias, RouteMetric |
    Format-Table -AutoSize
```

Kijk of het lokale thuisnetwerk (bijv. `192.168.1.0/24`) overlapt met het zakelijke subnet waar de interne server in staat.

4. **Test een netwerkschijf via volledig UNC-pad**: druk op `Win + R`, typ het volledige pad met FQDN (bijvoorbeeld `\\fs01.bedrijf.local\Afdeling`) en druk op Enter. Werkt dit wel terwijl de schijfletter (`G:`) faalt, herstel dan de netwerkverbinding of meld opnieuw aan.
5. **Verbreek en herstel de VPN-verbinding** (en test zo nodig kort via een 4G/5G-hotspot om een blokkade of subnetconflict op de thuisrouter uit te sluiten).

## Voorbeeld

```text output
Ticketnummer : M2612-0466
Melder       : D. Kuipers (Inkoop)
Melding      : VPN staat op Verbonden, internet werkt, maar intranet en G-schijf reageren niet.

Uitgevoerde controle:
- ipconfig /all: VPN-adapter actief met IP 10.250.4.18 en interne DNS 10.10.1.10.
- Clear-DnsClientCache uitgevoerd.
- Resolve-DnsName fs01 -> fout; Resolve-DnsName fs01.bedrijf.local -> 10.10.5.20 (OK).
- Test-NetConnection 10.10.5.20 -Port 445 -> TcpTestSucceeded : True.
- VPN volledig afgesloten en opnieuw verbonden zodat het DNS-achtervoegsel correct werd toegepast.
- Daarna werkten zowel http://intranet als de G-schijf weer direct.

Oplossing    : DNS-cache geleegd en VPN-sessie hernieuwd voor herstel interne DNS-suffix.
```

## Veelvoorkomende fouten

- Alleen vragen "Staat de VPN op verbonden?" zonder te testen of interne DNS en het doel-IP echt bereikbaar zijn.
- Direct de firewall of fileserver als oorzaak aanwijzen terwijl de thuisrouter van de gebruiker hetzelfde subnet gebruikt als het bedrijfsnetwerk.
- Alleen testen met `ping` terwijl ICMP op interne servers vaak geblokkeerd staat; gebruik altijd `Test-NetConnection` op de daadwerkelijke poort (`443` voor HTTPS, `445` voor SMB).

## Controle achteraf

Laat de gebruiker zowel het intranet in de browser openen als een bestand op de netwerkschijf inzien. Blijft interne DNS of routering falen terwijl internet via de hotspot wel werkt, verzamel dan de uitvoer van `ipconfig /all`, `Resolve-DnsName` en `Get-NetRoute` en escaleer het ticket naar Netwerkbeheer.

---
id: sd-fin-laptop-lader-waarschuwing-te-laag-wattage
title: Melding Trage oplader bij USB-C opladen onderzoeken en oplossen
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los de Windows-melding Trage oplader op door het wattage van de USB-C-adapter, de laadkabel en de gebruikte poort of het dockingstation te controleren.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [USB-C PD, Windows 11, Hardware]
tags: [trage oplader, USB-C, wattage, voedingsadapter, batterij, opladen, Power Delivery, dockingstation, laptop]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-laptop-laadt-niet-op-usb-c-adapter-diagnose, servicedesk-dockingstation-opladen-verbinding-diagnosepad, sd-fin-dock-monitor-geen-signaal-stroom-reset]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 11 toont rechtsonder een melding zoals `Trage oplader` (*Slow charger*) en een geel waarschuwingsdriehoekje bij het batterij-icoon zodra de laptop minder vermogen (wattage) ontvangt dan voor normaal gebruik en opladen nodig is. Daardoor laadt de accu extreem langzaam op of loopt deze tijdens zwaar gebruik zelfs langzaam leeg. Met deze controle achterhaal je binnen enkele minuten of de adapter, de kabel, de monitor of het dockingstation de bottleneck is.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding `Trage oplader` bij gebruik van een losse USB-C-lader | Gebruiker gebruikt een telefoon- of tabletlader (15W–30W) in plaats van een laptoplader (65W–100W+) | Laat het wattage op de sticker van de adapter controleren en gebruik de originele laptoplader |
| Melding verschijnt alleen bij opladen via een USB-C-monitor of dockingstation | Monitor of dock levert beperkt vermogen (bijv. 45W of 60W) terwijl een workstation-laptop 90W–130W vraagt | Sluit de eigen voedingsadapter rechtstreeks op de laptop aan naast het dock/scherm |
| Originele 65W/100W-adapter geeft toch `Trage oplader` | Verkeerde of beschadigde USB-C-kabel zonder 100W/E-Marker-ondersteuning, of losse stekker | Test met de originele kabel en op een andere USB-C-laadpoort van de laptop |
| Laptop laadt traag en geeft een BIOS-waarschuwing bij opstarten | Voedingsadapter van het dockingstation is te licht of een universele vervangingslader wordt niet herkend | Controleer het wattage van de dock-voeding (vaak 130W–180W nodig voor dock + laptop) |

## Stappenplan

1. **Controleer het wattage op de adapter**: laat de gebruiker de kleine opdruk op de voedingsadapter lezen (bijvoorbeeld `Output: 20V = 3.25A 65W` of `20V = 5A 100W`). Vergelijk dit met het benodigde vermogen van het laptopmodel (standaard zakelijke laptops vragen meestal minimaal `65W`; krachtigere modellen vaak `90W` tot `130W`).
2. **Controleer waar de laptop mee verbonden is**:
   - Zit de laptop op een **telefoonlader of powerbank**? Vervang deze direct door de zakelijke laptoplader.
   - Zit de laptop op een **USB-C-monitor of dockingstation**? Controleer of het dockingstation zelf de juiste (zwaardere) voedingsadapter heeft aangesloten. Een 65W-lader aan een dockingstation houdt na aftrek van het dock zelf vaak maar 45W over voor de laptop.
3. **Test een andere USB-C-poort op de laptop**: sluit de lader aan op de primaire oplaadpoort (vaak aangegeven met een stekker- of bliksemicoon).
4. **Controleer de huidige batterij- en laadstatus via PowerShell**:

```powershell safe
Get-CimInstance -ClassName Win32_Battery |
    Select-Object Name, BatteryStatus, EstimatedChargeRemaining, DesignVoltage
```

Een `BatteryStatus` van `2` betekent dat de laptop op netstroom werkt; bij `6` of `7` is de batterij actief aan het laden.

5. **Maak bij twijfel over de batterijconditie een Windows Battery Report aan**:

```cmd safe
powercfg /batteryreport /output "%TEMP%\battery-report.html"
```

Open het rapport in de browser om te zien of de accu gezond is en hoe het laadverloop zich gedraagt.

## Voorbeeld

```text output
Ticketnummer : M2612-0474
Melder       : S. Hendriks (Consultancy)
Melding      : Windows geeft gele waarschuwing 'Trage oplader' en batterijpercentage zakt tijdens Teams-calls.

Uitgevoerde controle:
- Gebruiker laadde een 14-inch zakelijke laptop (65W vereist) op via een 25W USB-C telefoonlader.
- Originele 65W USB-C laptoplader aangesloten op primaire USB-C-poort.
- Gele waarschuwing 'Trage oplader' verdween direct; batterijpercentage steeg binnen 5 minuten met 4%.

Oplossing    : Te lichte 25W-adapter vervangen door originele 65W USB-C laptoplader.
```

## Veelvoorkomende fouten

- Denken dat elke USB-C-adapter en elke USB-C-kabel geschikt is voor elke laptop, terwijl USB-C-laders variëren van 15W tot 240W.
- De 65W-laptoplader op het dockingstation aansluiten in plaats van de meegeleverde 130W/180W-dockingvoeding, waardoor de laptop te weinig vermogen krijgt.
- Direct de accu vervangen zonder eerst met een bekende, goed werkende originele lader te testen.

## Controle achteraf

Controleer samen met de gebruiker of het gele waarschuwingsdriehoekje bij het batterij-icoon is verdwenen en of het batterijpercentage binnen enkele minuten merkbaar stijgt. Blijft de melding `Trage oplader` ook met een tweede, gecontroleerde originele lader op een andere poort terugkomen, registreer dan het serienummer van laptop en adapter en schakel Werkplekbeheer in voor hardwareonderzoek.

---
id: sd-fin-beamer-vergaderruimte-geluid-over-hdmi
title: Geluid van presentatie via HDMI naar vergaderscherm of beamer sturen
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los het probleem op waarbij een presentatie op een vergaderscherm wel beeld geeft maar het geluid uit de laptop komt in plaats van de zaalspeakers.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, HDMI-audio, Vergaderruimte]
tags: [beamer, vergaderscherm, HDMI, geluid, speakers, presentatie, audio-uitvoer, vergaderruimte, laptop]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-teams-vergaderruimte-beamer-geluid-diagnose, sd-fin-headset-teams-gehoord-maar-geen-geluid, sd-fin-dock-monitor-geen-signaal-stroom-reset]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vlak voor een belangrijke presentatie of video in een vergaderruimte is er vaak haast: het beeld staat netjes op het grote scherm of de beamer, maar het geluid komt zacht uit de ingebouwde luidsprekers van de laptop in plaats van de luidsprekers in de ruimte. Meestal heeft Windows het standaard uitvoerapparaat niet automatisch omgeschakeld naar de HDMI- of USB-C-aansluiting van het scherm, of staat het volume op het vergaderscherm zelf gedempt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Beeld is goed, geluid komt uit de laptop zelf | Windows audio-uitvoer staat nog op `Luidsprekers (Realtek / intern)` in plaats van HDMI/DisplayPort-scherm | Schakel via het luidsprekericoon rechtsonder naar het vergaderscherm / de beamer |
| HDMI-scherm is gekozen in Windows, maar er is helemaal geen geluid | Volume op het vergaderscherm, de beamer of het wandpaneel staat op `0` of `Mute` | Controleer het fysieke volume en de mute-knop op de afstandsbediening of het wandpaneel |
| HDMI-apparaat staat niet in de lijst met afspeelapparaten | Gebruikte adapter (bijv. VGA- of eenvoudige DP-adapter) geeft geen audio door, of HDMI-audio is uitgeschakeld | Controleer kabeltype (gebruik direct HDMI of USB-C) en controleer `Uitgeschakelde apparaten` in Windows Geluid |
| Geluid van PowerPoint/YouTube werkt wel, maar geluid van Teams-vergadering niet | Microsoft Teams heeft een eigen geselecteerde luidspreker los van de Windows-standaard | Pas ook in Teams bij `Instellingen > Apparaten > Luidspreker` het uitvoerapparaat aan |

## Stappenplan

1. **Wissel direct het audio-uitvoerapparaat in Windows 11**:
   - Klik rechtsonder op de taakbalk op het luidspreker- of snelle-instellingenicoon (`Win + A`).
   - Klik op het pijltje (`>`) rechts naast de volumeregelaar om een geluidsuitvoer te kiezen.
   - Selecteer de naam van het vergaderscherm, de beamer of de HDMI/Intel/AMD High Definition Audio-uitgang (bijvoorbeeld `LG TV`, `Samsung`, `Crestron` of `Barco ClickShare`).
2. **Controleer het volume op twee plekken**:
   - Zet het Windows-volume op de laptop op minimaal 60%–80%.
   - Controleer het volume op het grote scherm, de soundbar of het bedieningspaneel in de vergaderruimte en haal eventuele `Mute` eraf.
3. **Controleer per-app audio (bijvoorbeeld browser, PowerPoint of Teams)**:
   - Open `Instellingen > Systeem > Geluid > Volumemixer`.
   - Controleer of de specifieke app (Chrome, Edge, PowerPoint of Teams) niet op een ander uitvoerapparaat of op `0%` staat.
4. **Controleer via PowerShell of het HDMI-audioapparaat door Windows wordt herkend**:

```powershell safe
Get-PnpDevice -Class AudioEndpoint -Status OK |
    Select-Object FriendlyName, Status |
    Format-Table -AutoSize
```

5. **Herstel bij een ontbrekend HDMI-audioapparaat**: koppel de HDMI- of USB-C-kabel één keer los en sluit deze stevig opnieuw aan terwijl het vergaderscherm aanstaat, zodat Windows de audio-handshake opnieuw uitvoert.

## Voorbeeld

```text output
Ticketnummer : M2612-0482
Melder       : E. Vos (Directiesecretariaat - Vergaderruimte B2)
Melding      : Video op groot scherm via HDMI heeft wel beeld, maar geluid komt uit laptop.

Uitgevoerde stappen:
- Via Win + A > Geluidsuitvoer stond Windows nog op 'Luidsprekers (Realtek Audio)'.
- Omgeschakeld naar 'Samsung Flip (Intel Display Audio)'.
- Volume op het grote scherm stond op 10 -> met afstandsbediening verhoogd naar 45.
- Korte video in PowerPoint getest: geluid helder over de zaalspeakers.

Oplossing    : Windows audio-uitvoer omgeschakeld naar HDMI-scherm en schermvolume verhoogd.
```

## Veelvoorkomende fouten

- Alleen het volume op de laptop voluit zetten zonder te controleren of het grote scherm of de zaalversterker zelf op `Mute` staat.
- Vergeten dat sommige oude verloopkabels (zoals VGA) fysiek geen geluidssignaal kunnen doorgeven; daarvoor is altijd HDMI, USB-C of een aparte audiokabel nodig.
- Na het wisselen van de Windows-uitvoer vergeten dat een al lopende Teams-vergadering haar eigen luidsprekerinstelling vasthoudt tot je die in Teams zelf aanpast.

## Controle achteraf

Speel samen met de gebruiker 5 seconden van de video of een kort geluidsfragment af om te bevestigen dat het geluid op een prettig volume uit de zaalspeakers komt zonder echo. Geeft het scherm ook met een tweede laptop geen geluid over HDMI, meld dan een ruimte-incident bij Facilitair / A/V-beheer met het ruimtenummer en het type aansluiting.
