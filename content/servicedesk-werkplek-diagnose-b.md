---
id: servicedesk-wachtwoord-verlopen-thuiswerk-vpn-kip-ei
title: Wachtwoord verlopen bij thuiswerken en VPN (kip-ei-probleem)
category: servicedesk
subcategory: Authenticatie & Thuiswerken
description: Diagnosepad voor thuiswerkers van wie het domeinwachtwoord is verlopen terwijl eerst een VPN-verbinding nodig is om het nieuwe wachtwoord lokaal te synchroniseren.
kind: troubleshooting
platform: Windows 10/11 / Active Directory
difficulty: gemiddeld
tech: [Active Directory, Windows 11, VPN, Microsoft Entra ID, Cached Credentials]
tags: [wachtwoord verlopen, password expired, vpn, thuiswerken, cached credentials, domeinwachtwoord, vergrendelscherm, ad synchronisatie, kip-ei probleem, sspr, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [aanmelden-domeinverbinding-diagnosepad, servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden, servicedesk-remote-support-sessie-veilig-begeleiden, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - Cached domain logon information | https://learn.microsoft.com/en-us/troubleshoot/windows-server/user-profiles-and-logon/cached-domain-logon-information | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een thuiswerker het domeinwachtwoord heeft gewijzigd of laten resetten, maar Windows bij het aanmelden het nieuwe wachtwoord weigert omdat de laptop nog geen verbinding heeft met een Domain Controller. Dit heet het kip-ei-probleem: voor VPN heb je het nieuwe wachtwoord nodig, maar om lokaal aan te melden verwacht Windows nog het oude wachtwoord uit de cache.

## Oorzaak en scenario-overzicht

Een domein-joined laptop bewaart standaard de hash van het laatst gebruikte wachtwoord in de lokale cache (Cached Credentials). Zolang de laptop buiten het bedrijfsnetwerk staat en de VPN-tunnel nog niet actief is, controleert Windows het aanmelden tegen deze oude cache.

| Situatie bij de thuiswerker | Aanmelden op Windows | VPN verbinden | Vervolgstap voor synchronisatie |
| :--- | :--- | :--- | :--- |
| Wachtwoord net gewijzigd via webportaal/SSPR, oud wachtwoord bekend | Met **oud** wachtwoord | Met **nieuw** wachtwoord | Vergrendel met `Win+L` en ontgrendel met nieuw wachtwoord |
| Wachtwoord gereset door servicedesk, oud wachtwoord bekend | Met **oud** wachtwoord | Met **nieuw** wachtwoord | Vergrendel met `Win+L` en ontgrendel met nieuw wachtwoord |
| Wachtwoord verlopen in AD, gebruiker nog niet gewijzigd | Met **oud** wachtwoord | Indien toegestaan via VPN-portaal of SSPR eerst wijzigen | Na wijziging en actieve VPN: `Win+L` en ontgrendelen |
| Oud wachtwoord vergeten en laptop niet op kantoor | Niet mogelijk via cache | Alleen mogelijk via Pre-Logon VPN (SBL / Always On) | Zonder Pre-Logon VPN moet de laptop tijdelijk naar kantoor |

## Stappenplan voor synchronisatie

Begeleid de gebruiker stap voor stap door de synchronisatie zodra het nieuwe wachtwoord in Active Directory of Entra ID actief is:

```text safe
1. Laat de gebruiker op Windows aanmelden met het OUDE wachtwoord (of Windows Hello PIN).
2. Controleer of thuisinternet werkt en start de VPN-client.
3. Laat de gebruiker op de VPN aanmelden met het NIEUWE wachtwoord (+ MFA).
4. Wacht 10 tot 15 seconden totdat de tunnel stabiel is en een Domain Controller bereikbaar is.
5. Laat de gebruiker de laptop vergrendelen met Windows-toets + L (NIET afmelden of herstarten).
6. Laat de gebruiker direct ontgrendelen met het NIEUWE wachtwoord (kies zo nodig Aanmeldingsopties -> Wachtwoord).
```

Controleer daarna vanaf de werkplek of de domeinrelatie en Kerberos-tickets kloppen:

```powershell safe
# Controleer de beveiligde verbinding met het domein en de actieve DC
nltest /sc_verify:contoso.local

# Bekijk wachtwoordstatus en verloopdatum van het gebruikersaccount
net user j.devries /domain

# Controleer of er geldige Kerberos-tickets aanwezig zijn
klist
```

> [!VERIFIEER] Sommige organisaties gebruiken Always On VPN (Device Tunnel) of Cisco/FortiClient Start Before Logon (SBL). Daarmee kan een gebruiker al op het vergrendelscherm met het nieuwe wachtwoord aanmelden. Controleer ook of Password Writeback (Entra ID P1/P2) actief is als het wachtwoord via SSPR wordt gewijzigd.

## Voorbeeld

Hieronder zie je de controle-uitvoer op werkstation `WKS-042` nadat gebruiker `j.devries` via VPN met `SRV-DC01.contoso.local` (`10.20.10.5`) heeft gesynchroniseerd:

```text output
PS C:\Users\j.devries> nltest /sc_verify:contoso.local
Flags: b0 HAS_IP  HAS_TIMESERV
Trusted DC Name \\SRV-DC01.contoso.local
Trusted DC Connection Status Status = 0 0x0 NERR_Success
Trust Verification Status = 0 0x0 NERR_Success
The command completed successfully

PS C:\Users\j.devries> net user j.devries /domain | Select-String "Password last set|Password expires|Account active"
Account active               Yes
Password last set            02-12-2026 09:41:12
Password expires             02-03-2027 09:41:12
```

## Veelvoorkomende fouten

- De gebruiker laten **herstarten** of **afmelden** direct na het starten van de VPN: de VPN-verbinding wordt dan verbroken voordat de lokale wachtwoordcache is bijgewerkt.
- Niet vragen naar **opgeslagen wachtwoorden op telefoon of tablet**: een verouderd e-mail- of wifi-profiel op een mobiel apparaat kan het AD-account telkens opnieuw vergrendelen (account lockout).
- Vergeten dat **Windows Hello (PIN of gezichtsherkenning)** de lokale wachtwoordcache niet bijwerkt; de gebruiker moet bij `Win+L` bewust ontgrendelen met het wachtwoord.
- Te snel testen na een SSPR-reset zonder rekening te houden met replicatietijd tussen Entra ID Connect en de on-premises Domain Controller.

## Controle achteraf

Laat de gebruiker de VPN verbreken, het scherm nog een keer vergrendelen met `Win+L` en opnieuw ontgrendelen met het **nieuwe** wachtwoord. Lukt dat offline en openen Outlook en Teams zonder wachtwoordprompt, dan is de lokale cache succesvol gesynchroniseerd.

---
id: servicedesk-browser-traag-cache-extensies-profiel-diagnose
title: Trage browser diagnosticeren via cache, extensies en profiel
category: servicedesk
subcategory: Werkplek & Applicaties
description: Stapsgewijze diagnose en herstelprocedure wanneer Edge, Chrome of Firefox traag reageert, vastloopt of webapplicaties niet meer goed weergeeft.
kind: troubleshooting
platform: Windows 10/11 / Chromium / Firefox
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Mozilla Firefox, PowerShell, Browserprofiel]
tags: [trage browser, slow browser, browser cache, cookies, extensies, extensions, incognito, inprivate, browserprofiel, hardware acceleration, edge, chrome, servicedesk]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-pdf-standaardprogramma-printproblemen-diagnose, servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden, geen-internet-diagnosepad, servicedesk-remote-support-sessie-veilig-begeleiden]
status: general
errorcodes: []
source: Microsoft Learn - Microsoft Edge Enterprise documentation | https://learn.microsoft.com/en-us/deployedge/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een gebruiker meldt dat websites traag laden, knoppen in een webapplicatie (zoals TOPdesk of SharePoint) niet reageren of de browser veel geheugen en CPU verbruikt. Door gestructureerd te isoleren voorkom je dat je onnodig favorieten of instellingen wist.

## Isolatiematrix voor browserproblemen

Werk altijd van licht naar zwaar: test eerst zonder data te verwijderen voordat je cache wist of het profiel vernieuwt.

| Diagnose-stap | Testmethode | Wat het aantoont als het nu wel werkt | Aanbevolen vervolgactie |
| :--- | :--- | :--- | :--- |
| 1. Hard refresh | `Ctrl+F5` op de webpagina | Verouderde paginacache of vastgelopen script | Cache en cookies wissen voor deze specifieke site |
| 2. Privévenster | Open InPrivate (`Ctrl+Shift+N`) of Incognito | Probleem zit in cookies, sessietoken of extensies | Schakel extensies een voor een uit en wis cookies |
| 3. Browser Taakbeheer | Druk op `Shift+Esc` in Edge of Chrome | Een specifieke tab, web-app of extensie vreet CPU/RAM | Sluit zware tab of verwijder problematische extensie |
| 4. Andere browser | Test dezelfde URL in tweede browser | Oorzaak ligt lokaal in het eerste browserprofiel | Reset instellingen of hernoem het browserprofiel |
| 5. Hardwareversnelling | Schakel grafische versnelling tijdelijk uit | Conflict met GPU-stuurprogramma (knipperen/bevriezen) | Update grafische driver of laat versnelling uit |

## Inspectie en veilig profiel hernoemen

Controleer eerst met PowerShell hoeveel geheugen de browserprocessen gebruiken en hoe groot de lokale profielmap is:

```powershell safe
# Geheugengebruik van Edge en Chrome processen optellen (in MB)
Get-Process msedge, chrome -ErrorAction SilentlyContinue |
  Group-Object ProcessName |
  Select-Object Name, Count, @{Name='RAM_MB';Expression={[math]::Round(($_.Group | Measure-Object WorkingSet64 -Sum).Sum / 1MB, 1)}}

# Grootte van het standaard Microsoft Edge profiel bekijken
$edgeProfile = "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default"
if (Test-Path $edgeProfile) {
    $bytes = (Get-ChildItem $edgeProfile -Recurse -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
    [PSCustomObject]@{ ProfielPad = $edgeProfile; Grootte_MB = [math]::Round($bytes / 1MB, 1) }
}
```

Blijft de browser ook na het wissen van cache en uitschakelen van extensies traag of corrupt? Hernoem het profiel in plaats van het te verwijderen, zodat je altijd terug kunt en het bestand `Bookmarks` kunt kopiëren:

```powershell change
# Sluit Edge eerst netjes en controleer of geen proces meer draait
Stop-Process -Name msedge -Force -ErrorAction SilentlyContinue

# Hernoem de map Default naar Default.old zodat bij herstart een schoon profiel ontstaat
$userData = "$env:LOCALAPPDATA\Microsoft\Edge\User Data"
Rename-Item -Path "$userData\Default" -NewName "Default.old_$(Get-Date -Format 'yyyyMMdd')"
```

> [!VERIFIEER] In beheerde omgevingen kunnen GPO's of Microsoft Intune beleid afdwingen (bekijk `edge://policy` of `chrome://policy`), zoals verplichte extensies, geblokkeerde InPrivate-modus of automatische profiel-synchronisatie via Entra ID. Controleer eerst of favorieten gesynchroniseerd zijn voordat je een profiel hernoemt.

## Voorbeeld

Diagnose op werkstation `WKS-042` (`contoso.local`) waarbij de gebruiker klaagde over een vastlopende browser met 42 open tabbladen en een gegroeide cachemap:

```text output
Name   Count RAM_MB
----   ----- ------
msedge    38 3842.6

ProfielPad                                                  Grootte_MB
----------                                                  ----------
C:\Users\j.devries\AppData\Local\Microsoft\Edge\User Data\Default  2640.4
```

## Veelvoorkomende fouten

- Direct het hele browserprofiel verwijderen zonder vooraf te controleren of **favorieten** en lokaal opgeslagen werkdata zijn geback-upt of gesynchroniseerd.
- De optie **Wachtwoorden** of **Alle cookies** onnodig aanvinken bij het wissen van browsegegevens, waardoor de gebruiker overal opnieuw moet inloggen met MFA.
- Niet eerst in een **InPrivate/Incognito-venster** testen, waardoor je onterecht een storing bij de webapplicatie of server vermoedt.
- Vergeten dat **achtergrondextensies** en ingeschakelde opstartboost (`Startup boost`) processen actief houden nadat het browservenster is gesloten.

## Controle achteraf

Herstart de browser, open de eerder trage bedrijfsapplicatie en controleer met `Shift+Esc` of `Get-Process` dat het geheugengebruik en de laadtijd weer normaal zijn. Controleer samen met de gebruiker of alle favorieten en aanmeldingsstatussen nog aanwezig zijn.

---
id: servicedesk-pdf-standaardprogramma-printproblemen-diagnose
title: PDF-standaardprogramma en printproblemen diagnosticeren
category: servicedesk
subcategory: Werkplek & Randapparatuur
description: Oplossen van PDF-openingsproblemen, onjuiste bestandsassociaties en vastlopende PDF-afdrukken in Windows, browsers en Adobe Acrobat Reader.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Adobe Acrobat Reader, Microsoft Edge, Print Spooler, PDF]
tags: [pdf, standaardprogramma, default apps, adobe reader, printproblemen, printing, print spooler, protected mode, bestandsassociatie, file association, afdrukken als afbeelding, servicedesk]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-browser-traag-cache-extensies-profiel-diagnose, servicedesk-remote-support-sessie-veilig-begeleiden, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: general
errorcodes: []
source: Microsoft Learn - Troubleshoot printing issues in Windows | https://learn.microsoft.com/en-us/troubleshoot/windows-client/printing/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer gebruikers PDF-bestanden niet in het gewenste programma (meestal Adobe Acrobat Reader) kunnen openen, interactieve formulieren niet werken, of PDF's niet, half of met vreemde tekens worden afgedrukt terwijl Word-documenten wel goed printen.

## Veelvoorkomende symptomen en oplossingsrichting

PDF-problemen vallen grofweg uiteen in bestandsassociaties (welk programma opent `.pdf`) en de afdrukketen (PDF-renderer, printerdriver en Windows Print Spooler).

| Symptoom | Meest waarschijnlijke oorzaak | Directe diagnose / oplossing |
| :--- | :--- | :--- |
| PDF opent steeds in Edge in plaats van Adobe Reader | Windows-update of browser nam `.pdf` associatie over | Stel standaard-app opnieuw in via Instellingen -> Standaard-apps -> `.pdf` |
| Invulvelden of digitale handtekeningen missen | PDF wordt geopend in de browser-viewer i.p.v. Adobe | Download het bestand eerst lokaal en open het in Adobe Reader |
| PDF print lege pagina's, zwarte blokken of vreemde tekens | Lettertype- of PostScript/PCL-driverconflict | Gebruik in Adobe: Afdrukken -> Geavanceerd -> **Afdrukken als afbeelding** |
| Afdruktaak blijft op `Bezig met afdrukken` of `Fout` staan | Vastgelopen Print Spooler of corrupte spooltaak | Controleer wachtrij en herstart de Print Spooler-service |
| Adobe Reader opent niet of crasht bij openen van netwerk-PDF | Conflict met Beveiligde modus (Protected Mode) | Test tijdelijk op lokaal bureaublad; controleer Adobe-updates en vertrouwde locaties |

## Diagnose met PowerShell

Controleer eerst de huidige bestandsassociatie, printerstatus, openstaande printtaken en de Print Spooler-service:

```powershell safe
# Controleer geregistreerde .pdf bestandsassociatie op systeemniveau
cmd /c "assoc .pdf"

# Toon geïnstalleerde printers en hun huidige status
Get-Printer | Select-Object Name, ComputerName, PrinterStatus, DriverName

# Bekijk vastgelopen afdruktaken op alle printers
Get-Printer | ForEach-Object { Get-PrintJob -PrinterName $_.Name -ErrorAction SilentlyContinue } |
  Select-Object PrinterName, ID, DocumentName, UserName, JobStatus

# Controleer de status van de Windows Print Spooler
Get-Service -Name Spooler
```

Als een lokale afdruktaak vastzit en niet via de wachtrij te annuleren is, leeg je de lokale spoolmap en herstart je de service als beheerder:

```powershell change admin
# Stop Print Spooler, verwijder vastgelopen lokale spoolbestanden en start opnieuw
Stop-Service -Name Spooler -Force
Remove-Item -Path "C:\Windows\System32\spool\PRINTERS\*" -Force -ErrorAction SilentlyContinue
Start-Service -Name Spooler
Get-Service -Name Spooler
```

> [!VERIFIEER] In domeinomgevingen kan een GPO of Intune-profiel (`DefaultAssociationsConfiguration`) de `.pdf`-koppeling bij het volgende aanmelden terugzetten naar Edge of Adobe. Ook verschillen menu-items in Adobe Acrobat Reader tussen de nieuwe interface ("Nieuwe Acrobat") en de klassieke weergave.

## Voorbeeld

Uitvoer op werkstation `WKS-042` verbonden met netwerkprinter `PRT-FIN-01` op printserver `SRV-PRINT-01.contoso.local` (`10.20.10.25`):

```text output
PS C:\> cmd /c "assoc .pdf"
.pdf=MSEdgePDF

PS C:\> Get-Printer -Name "*FIN*" | Select-Object Name, ComputerName, PrinterStatus, DriverName
Name        ComputerName                PrinterStatus DriverName
----        ------------                ------------- ----------
PRT-FIN-01  SRV-PRINT-01.contoso.local  Normal        HP Universal Printing PCL 6

PS C:\> Get-PrintJob -PrinterName "\\SRV-PRINT-01.contoso.local\PRT-FIN-01" | Select-Object ID, DocumentName, JobStatus
ID DocumentName             JobStatus
-- ------------             ---------
84 Factuur_2026_1104.pdf    Error, Printing
```

## Veelvoorkomende fouten

- Alleen de knop **Openen met** gebruiken zonder het vinkje **Altijd gebruiken voor het openen van .pdf-bestanden** te selecteren, waardoor het probleem de volgende keer terugkomt.
- Een **gedeelde netwerkprintserver-spooler** herstarten zonder overleg: daarmee onderbreek je lopende printtaken van andere afdelingen; leeg eerst alleen de vastgelopen taak op de eigen werkplek.
- **Protected Mode** in Adobe Reader permanent uitschakelen als snelle oplossing, terwijl dit een belangrijke beveiligingslaag tegen kwaadaardige PDF's verzwakt.
- Niet testen of een ander bestand (zoals een Word-document of Windows-testpagina) wel afdrukt, waardoor je een algemene printerstoring aanziet voor een PDF-probleem.

## Controle achteraf

Laat de gebruiker een PDF dubbelklikken vanuit Verkenner om te bevestigen dat het juiste standaardprogramma opent. Print vervolgens een testpagina of het probleemdocument en controleer dat de wachtrij daarna weer leeg is (`Get-PrintJob` geeft geen foutstatus meer).

---
id: servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden
title: Thuis-wifi en bedrijfsstoring snel van elkaar onderscheiden
category: servicedesk
subcategory: Netwerk & Eerstelijnsdiagnose
description: Systematische triage voor servicedeskmedewerkers om binnen enkele minuten te bepalen of een verbindingsprobleem bij het thuisnetwerk of bij de bedrijfsinfrastructuur ligt.
kind: troubleshooting
platform: Windows 10/11 / Netwerk
difficulty: beginner
tech: [Wi-Fi, VPN, DNS, ICMP, PowerShell]
tags: [thuiswerken, thuis wifi, bedrijfsstoring, netwerkdiagnose, triage, hotspot, packet loss, vpn storing, latency, eerstelijn, isoleren, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, servicedesk-wachtwoord-verlopen-thuiswerk-vpn-kip-ei, itil-incident-probleem-wijziging]
status: practice
errorcodes: []
source: Microsoft Learn - Network troubleshooting in Windows | https://learn.microsoft.com/en-us/windows-server/networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze triage wanneer een thuiswerker meldt dat VPN wegvalt, Teams hapert of bedrijfsapplicaties niet bereikbaar zijn. Binnen enkele minuten bepaal je of de oorzaak lokaal bij het thuisnetwerk/de internetprovider ligt of bij een storing in de bedrijfsomgeving.

## Beslismatrix: thuisnetwerk versus bedrijfsstoring

Door vier korte isolatietests uit te voeren kun je de twee oorzaken objectief scheiden zonder te gokken.

| Controle | Wijst op thuis-wifi / ISP | Wijst op bedrijfsstoring / VPN |
| :--- | :--- | :--- |
| 1. Mobiele hotspot-test (4G/5G) | Alles werkt direct vloeiend via hotspot | Zelfde foutmelding blijft ook via mobiele hotspot |
| 2. Signaal en ping naar thuisrouter | Zwak signaal (onder 50%), hoge ping of packet loss naar `192.168.x.1` | Stabiele ping onder 5 ms en 0% verlies naar thuisrouter |
| 3. Extern internet vs interne dienst | Ook publieke websites laden traag of niet | Publiek internet werkt prima, alleen VPN of interne server faalt |
| 4. Meldingen van collega's | Alleen deze ene thuiswerker heeft last | Meerdere gebruikers (ook op kantoor) melden dezelfde uitval |

## Snelle triage met PowerShell

Voer tijdens het gesprek of een korte remotesessie deze niet-wijzigende metingen uit om de volledige keten van wifi tot bedrijfsdienst in beeld te krijgen:

```powershell safe
# 1. Bekijk wifi-signaalsterkte, band (2.4 vs 5 GHz) en verbindingssnelheid
netsh wlan show interfaces | Select-String "SSID|Radio type|Signal|Receive rate|Transmit rate"

# 2. Bepaal de standaardgateway (thuisrouter) en test bereikbaarheid
$gw = (Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Sort-Object RouteMetric | Select-Object -First 1).NextHop
Test-Connection -ComputerName $gw -Count 4

# 3. Test publieke DNS en TCP-verbinding naar de VPN- of webgateway
Resolve-DnsName -Name "vpn.contoso.local" -ErrorAction SilentlyContinue
Test-NetConnection -ComputerName "vpn.contoso.local" -Port 443
```

> [!VERIFIEER] Sommige thuisrouters, firewalls of VPN-gateways blokkeren ICMP (ping). Geeft `Test-Connection` een time-out op een externe host terwijl websites wel laden, gebruik dan altijd een TCP-poorttest via `Test-NetConnection -Port 443`.

## Voorbeeld

Triage-uitvoer bij een thuiswerker op zolder (`WKS-042`): het wifi-signaal is zwak op 2,4 GHz en de ping naar de thuisrouter (`192.168.178.1`) vertoont hoge uitschieters en pakketverlies, terwijl `vpn.contoso.local` (`10.20.10.5`) via een 5G-hotspot direct reageert:

```text output
    SSID                   : ThuisNetwerk_24
    Radio type             : 802.11n
    Receive rate (Mbps)    : 26
    Transmit rate (Mbps)   : 19.5
    Signal                 : 36%

Source        Destination     IPV4Address      Bytes    Time(ms)
------        -----------     -----------      -----    --------
WKS-042       192.168.178.1   192.168.178.1    32       148
WKS-042       192.168.178.1   192.168.178.1    32       Request timed out
WKS-042       192.168.178.1   192.168.178.1    32       214
WKS-042       192.168.178.1   192.168.178.1    32       92
```

Conclusie: geen bedrijfsstoring, maar een instabiele thuis-wifi. Advies aan gebruiker: tijdelijk met UTP-kabel testen, dichter bij de router gaan zitten of overschakelen naar 5 GHz.

## Veelvoorkomende fouten

- Alleen een **speedtest** laten doen: een hoge downloadsnelheid sluit korte wifi-onderbrekingen (packet loss en jitter) niet uit, terwijl VPN en Teams daar direct op wegvallen.
- Direct een **incident escaleren naar netwerkbeheer** zonder eerst via een mobiele hotspot te verifiëren of het probleem losstaat van het thuisnetwerk.
- De gebruiker met een technisch verhaal afwimpelen als "het ligt aan uw eigen wifi" in plaats van concreet bewijs (hotspot-test) en een praktische tip (netwerkkabel of router herstarten) te geven.
- Vergeten om in TOPdesk of de storingspagina te checken of er al een **major incident** loopt voor de VPN-gateway of Microsoft 365.

## Controle achteraf

Verifieer na de aanpassing (bijvoorbeeld aansluiten op een UTP-kabel of overstap naar 5 GHz) met `Test-Connection` naar de gateway en `Test-NetConnection -Port 443` naar de bedrijfsdienst dat de responstijd stabiel onder 20 ms blijft zonder pakketverlies en dat de VPN-tunnel actief blijft.

---
id: servicedesk-remote-support-sessie-veilig-begeleiden
title: Remote support-sessie veilig opzetten en begeleiden
category: servicedesk
subcategory: Remote Support & Security
description: Praktische procedure en communicatiesjabloon om een schermovernamesessie veilig te verifiëren, AVG-proof uit te voeren en netjes af te sluiten.
kind: procedure
platform: Windows 10/11 / Platformonafhankelijk
difficulty: beginner
tech: [Quick Assist, TeamViewer, Intune Remote Help, UAC, AVG]
tags: [remote support, schermovername, quick assist, teamviewer, remote help, verificatie, social engineering, privacy, avg, uac, servicedesk, gebruiker begeleiden]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-wachtwoord-verlopen-thuiswerk-vpn-kip-ei, servicedesk-browser-traag-cache-extensies-profiel-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn - Use Quick Assist to help users | https://learn.microsoft.com/en-us/windows/client-management/client-tools/quick-assist | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij elke sessie waarin je het scherm van een gebruiker bekijkt of overneemt (zoals met Microsoft Quick Assist, Intune Remote Help of TeamViewer). Zo voorkom je social engineering, respecteer je de privacy (AVG) van de gebruiker en houd je de sessie transparant en professioneel.

## Fasering en veiligheidsregels

Elke remote support-sessie volgt vijf vaste fasen met duidelijke beveiligings- en privacygrenzen:

| Fase | Actie van de servicedeskmedewerker | Verplichte veiligheids- en privacyregel |
| :--- | :--- | :--- |
| 1. Verificatie | Controleer naam, ticketnummer en werkpleknummer | Start nooit een overname zonder gekoppeld ticket en identiteitscheck |
| 2. Privacy & toestemming | Vraag expliciet toestemming om mee te kijken of over te nemen | Vraag de gebruiker vertrouwelijke vensters (HR, mail, bank) te sluiten |
| 3. Sessie starten | Laat gebruiker de officiële tool openen en geef de sessiecode door | Installeer nooit onbekende externe remote-tools van internet |
| 4. Uitvoeren | Kondig elke klik of wijziging hardop aan; werk doelgericht | Vraag nooit om het wachtwoord van de gebruiker; open alleen nodige mappen |
| 5. Afsluiten | Beëindig de sessie zichtbaar en controleer of alles werkt | Log uitgevoerde wijzigingen en toolgebruik in het TOPdesk-ticket |

## Gesprekssjabloon en werkplekverificatie

Gebruik dit vaste communicatiesjabloon zodat de gebruiker precies weet wat er gebeurt:

```text safe
[Start sessie]
"Ik wil graag even meekijken op uw scherm via [Quick Assist / Remote Help] voor melding [M2612-xxxx].
Vindt u het goed als ik een sessie start? Wilt u eerst eventuele privé- of vertrouwelijke schermen sluiten?"

[Tijdens overname]
"Ik neem nu even de muis over om de netwerkinstellingen te bekijken. Ik open nu PowerShell om uw werkpleknaam
en printerstatus te controleren. Ik typ nergens uw wachtwoord in; als er een aanmeldscherm komt, mag u dat zelf doen."

[Afsluiten]
"Het probleem is opgelost en getest. Ik sluit de remote-sessie nu aan mijn kant af, dan ziet u de balk bovenin verdwijnen.
Ik noteer de oplossing in uw melding en stuur u de bevestiging."
```

Controleer aan het begin van een sessie met een kort commando of je echt op het juiste apparaat en onder het juiste gebruikersaccount zit:

```powershell safe
# Verifieer apparaatnaam, ingelogde gebruiker en IP-adres
[PSCustomObject]@{
    ComputerName = $env:COMPUTERNAME
    UserName     = (whoami)
    Domain       = (Get-CimInstance Win32_ComputerSystem).Domain
    IPAddress    = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike "*Loopback*" -and $_.PrefixOrigin -ne "WellKnown" } | Select-Object -First 1).IPAddress
}
```

> [!VERIFIEER] Welke remote-tool is toegestaan (Quick Assist, Microsoft Intune Remote Help, TeamViewer Corporate of BeyondTrust) verschilt per organisatie. Let op dat standaard Quick Assist bij UAC-prompts een zwart scherm kan tonen; voor beheertaken is een tool met UAC-ondersteuning of een apart admin-account nodig.

## Voorbeeld

Verificatie-uitvoer en korte sessienotitie voor ticket `M2612-0148` op werkstation `WKS-042` (`contoso.local`):

```text output
ComputerName UserName          Domain        IPAddress
------------ --------          ------        ---------
WKS-042      CONTOSO\j.devries contoso.local 10.20.10.42

--- Ticketnotitie TOPdesk (M2612-0148) ---
Remote tool : Intune Remote Help (toestemming gebruiker verkregen om 10:14)
Actie       : .pdf bestandsassociatie hersteld naar Adobe Acrobat Reader en test-PDF geprint.
Afgesloten  : 10:22, sessie door behandelaar beëindigd, gebruiker akkoord.
```

## Veelvoorkomende fouten

- De muis overnemen **zonder aankondiging**, waardoor de gebruiker schrikt of tegelijk de muis beweegt.
- De gebruiker vragen om zijn **wachtwoord op te noemen** of in de chat te zetten in plaats van hem het zelf te laten invullen of een eigen admin-account te gebruiken.
- Tijdens de sessie ongevraagd in **e-mailmappen, Downloads of Teams-chats** klikken terwijl dat voor de storing niet nodig is (schending AVG en vertrouwen).
- Vergeten de remote-sessie **actief te beëindigen** of een verhoogd beheerdersvenster (`Run as administrator`) open te laten staan na het gesprek.

## Controle achteraf

Controleer dat de remote-sessie volledig is afgesloten (geen actieve overnamebalk meer zichtbaar bij de gebruiker), sluit alle geopende beheerdersvensters (`cmd`, `PowerShell`, `services.msc`) en leg tijdstip, tool, werkpleknaam en uitgevoerde handelingen vast in het ticketsysteem.
