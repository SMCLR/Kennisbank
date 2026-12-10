---
id: email-outlook-problemen-diagnosepad
title: E-mail- en Outlook-problemen: diagnosepad
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Stapsgewijs diagnosepad voor verzend-, ontvangst-, synchronisatie- en aanmeldproblemen in Microsoft Outlook en Microsoft 365, van webmailtest tot OST- en profielherstel.
kind: troubleshooting
platform: Windows 10/11; Microsoft 365 (Outlook klassiek en nieuw)
version: Outlook voor Microsoft 365 (klassiek en nieuw); gedrag en paden verschillen per clientvariant
difficulty: beginner
tech: [Outlook, Microsoft 365, Exchange Online, DNS, PowerShell]
tags: [outlook, e-mail, email, mail werkt niet, outlook start niet, verzenden lukt niet, ontvangen lukt niet, ost, pst, scanpst, autodiscover, outlook profiel, cached exchange mode, veilige modus, safe mode, owa, webmail, ndr, bounce, 0x8004010f, 0x800ccc0e, synchronisatie, microsoft 365]
wp: [B1-K1-W1, B1-K1-W2, B1-K3-W2]
related: [exchange-online-mailbox-beheer, m365-licenties-toewijzen, dns-werkt-niet-diagnosepad, emailbeveiliging-spf-dkim-dmarc, oplossing-documenteren-escaleren, certificaat-ssl-fouten-diagnosepad]
rights: Standaardgebruiker voor webmailtest, veilige modus, OST-herbouw en nieuw Outlook-profiel; beheerder voor Exchange Online- en DNS-wijzigingen
status: general
errorcodes: [0x8004010F, 0x800CCC0E, 550 5.1.1, 550 5.7.1, 552 5.2.2]
source: Microsoft Support - Outlook help en probleemoplossing | https://support.microsoft.com/en-us/outlook | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Outlook documentatie | https://learn.microsoft.com/en-us/outlook/ | unverified | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Resolve-DnsName | https://learn.microsoft.com/en-us/powershell/module/dnsclient/resolve-dnsname | official | niet live gecontroleerd (2026-12)
---

## Doel

Snel isoleren waar een e-mailstoring zit: in de lokale Outlook-client, in het gebruikersaccount of de licentie, in het netwerk (DNS/Autodiscover), of bij de ontvangende of verzendende mailserver. Door eerst webmail te testen voorkom je dat je onnodig profielen of lokale bestanden herbouwt terwijl het probleem aan de serverkant zit.

## Wanneer gebruik je dit?

- Een gebruiker kan geen e-mail meer verzenden of ontvangen; berichten blijven hangen in **Postvak UIT**.
- Outlook start niet op, blijft hangen op *Profiel laden* of crasht direct na het openen.
- Outlook vraagt herhaaldelijk om een wachtwoord of meldt *Verbinding verbroken* / *Bezig met proberen verbinding te maken*.
- E-mails komen terug met een foutbericht van de mailserver (Non-Delivery Report / NDR / bounce).
- Nieuwe e-mails zijn wel zichtbaar op een telefoon of in webmail, maar niet in Outlook op de pc.

## Klassiek Outlook versus Nieuw Outlook

Voordat je lokale herstelstappen uitvoert, controleer je welke Outlook-variant de gebruiker draait. De probleemoplossing verschilt sterk.

| Kenmerk | Klassiek Outlook (`outlook.exe`) | Nieuw Outlook (`olk.exe`) |
|---|---|---|
| Architectuur | Klassieke Windows-desktopapp (Win32) | Webgebaseerde MSIX-app |
| Lokale opslag | OST-bestanden (Exchange/IMAP) en PST-archieven | Lokale app-cache, synchronisatie via cloud |
| Profielbeheer | Configuratiescherm (`mlcfg32.cpl`) of `/profiles` | Accounts direct in app-instellingen beheren |
| Invoegtoepassingen | COM-add-ins en web-add-ins (test met `/safe`) | Alleen web-add-ins |
| Herstel van app-cache | OST hernoemen of nieuw MAPI-profiel maken | App herstellen/opnieuw instellen via Windows Instellingen |

> [!VERIFIEER] Microsoft ontwikkelt het nieuwe Outlook (`olk.exe`) actief door; ondersteuning voor offline gebruik, PST-bestanden en eventuele opdrachtregelopties kan per release wijzigen. Controleer het actuele gedrag in je eigen Microsoft 365-tenant.

## Diagnosepad

Werk de stappen van boven naar beneden af en leg elke uitkomst kort vast in het ticket.

1. **Test in webmail (Outlook on the Web / OWA)**: laat de gebruiker inloggen op `https://outlook.office.com` (of de lokale webmail-URL) en een testmail sturen.
   - Werkt webmail **wel** (aanmelden, nieuwe mail zichtbaar, verzenden lukt)? -> Account, postvak en mailserver werken; de oorzaak zit in de lokale Outlook-client. Ga naar stap 4.
   - Werkt webmail **niet** (aanmelden faalt, foutmelding, postvak vol of mail komt terug)? -> De oorzaak zit in account, licentie, netwerk of mailserver. Ga naar stap 2 en 3.
2. **Controleer netwerk, DNS en bereikbaarheid**: controleer of internet werkt en of DNS de juiste `MX`- en `autodiscover`-records teruggeeft en TCP-poort 443 naar de maildienst openstaat.
   - Faalt naamresolutie of poort 443? -> Los eerst het netwerk- of DNS-probleem op (zie `dns-werkt-niet-diagnosepad`) of controleer proxy/SSL-inspectie.
   - Netwerk en DNS kloppen? -> Ga naar stap 3.
3. **Controleer account, licentie, wachtwoord en quota**:
   - Is het account geblokkeerd, het wachtwoord verlopen of een MFA-bevestiging nodig?
   - Heeft de gebruiker nog een actieve Exchange Online-licentie en is het postvak niet vol (foutcode `552 5.2.2`)?
   - Komt alleen mail naar specifieke ontvangers terug? -> Analyseer de NDR in stap 8.
4. **Controleer verbindingsstatus en Postvak UIT in Outlook**:
   - Kijk rechtsonder in de statusbalk van klassiek Outlook: staat daar *Offline werken*, *Verbinding verbroken* of *Wachtwoord vereist*? Schakel op het tabblad **Verzenden/ontvangen** zo nodig *Offline werken* uit.
   - Zit er een bericht met een te grote bijlage (vaak groter dan 25-35 MB) vast in **Postvak UIT**? Zet Outlook tijdelijk op *Offline werken*, verplaats of verwijder het blokkerende bericht en schakel weer online.
   - Helpt dit niet? -> Ga naar stap 5.
5. **Start klassiek Outlook in veilige modus** (`outlook.exe /safe`): hiermee laad je Outlook zonder COM-invoegtoepassingen en aangepaste weergaven.
   - Start en werkt Outlook nu **wel** normaal? -> Een invoegtoepassing (bijv. PDF-, CRM- of oude antivirus-add-in) is de oorzaak. Schakel via **Bestand -> Opties -> Invoegtoepassingen -> COM-invoegtoepassingen (Start...)** invoegtoepassingen een voor een uit om de boosdoener te vinden.
   - Blijft het probleem bestaan (of betreft het nieuw Outlook)? -> Ga naar stap 6.
6. **Controleer opgeslagen referenties en lokale gegevensbestanden (OST/PST)**:
   - Bij herhaalde wachtwoordprompts op Windows: controleer **Referentiebeheer** (*Windows Credential Manager*) op verouderde `MicrosoftOffice16` / Outlook-vermeldingen en verwijder deze na sluiten van Outlook.
   - Controleer bij klassiek Outlook de grootte van het `.ost`-bestand in `%LOCALAPPDATA%\Microsoft\Outlook` (de standaardlimiet is 50 GB; bij naderen van de limiet wordt Outlook extreem traag of stopt synchronisatie).
   - Voor Exchange/Microsoft 365-accounts: sluit Outlook volledig af, hernoem het `.ost`-bestand naar `.ost.old` en start Outlook opnieuw. Outlook bouwt automatisch een verse kopie vanaf de server.
   - Voor een corrupt `.pst`-archiefbestand: sluit Outlook af, maak eerst een kopie van het `.pst`-bestand en herstel het daarna met `SCANPST.EXE`.
   - Bij nieuw Outlook: sluit de app en gebruik **Instellingen -> Apps -> Geïnstalleerde apps -> Outlook (new) -> Geavanceerde opties -> Herstellen** (en zo nodig **Opnieuw instellen**).
7. **Maak een nieuw Outlook-profiel aan (klassiek Outlook)**: blijft klassiek Outlook fouten geven zoals `0x8004010F` (gegevensbestand niet toegankelijk) of start het niet door? Open profielbeheer met `outlook.exe /profiles` of `control.exe mlcfg32.cpl`, maak een **nieuw** profiel aan (verwijder het oude pas na controle), koppel het account opnieuw en stel het nieuwe profiel in als standaard.
8. **Analyseer NDR-foutcodes (bounce) en escaleer indien nodig**: als verzenden of ontvangen mislukt met een servermelding, lees de drie-cijferige SMTP-code en uitgebreide statuscode uit de NDR en escaleer met de volledige foutmelding (en bij ontvangstproblemen de berichtheaders) naar de Exchange- of mailbeheerder.

## Veelvoorkomende NDR- en Outlook-foutcodes

| Code | Betekenis | Waarschijnlijke oorzaak en vervolgstap |
|---|---|---|
| `0x8004010F` | Outlook-gegevensbestand is niet toegankelijk | Beschadigd Outlook-profiel of OST-pad; bouw OST opnieuw op of maak een nieuw profiel |
| `0x800CCC0E` | Kan geen verbinding maken met de server | Netwerk, firewall, VPN of verkeerde server-/poortinstelling bij IMAP/SMTP |
| `550 5.1.1` | Ontvanger bestaat niet (User unknown) | Typfout in e-mailadres, verouderde auto-aanvulcache in Outlook of account verwijderd |
| `550 5.7.1` | Bezorging niet toegestaan (Delivery not authorized) | Afzender geblokkeerd door SPF/DKIM/DMARC, blokkeerlijst of ontbrekende verzendrechten |
| `552 5.2.2` | Postvak vol (Mailbox full) | Postvak van ontvanger (of eigen archief/limiet) overschrijdt het quotum |

## Commando's

DNS-records en HTTPS-bereikbaarheid voor mail en Autodiscover controleren (alleen lezen):

```powershell safe
Resolve-DnsName -Name contoso.nl -Type MX
Resolve-DnsName -Name autodiscover.contoso.nl -Type CNAME
Test-NetConnection -ComputerName outlook.office365.com -Port 443
```

Lokale OST- en PST-bestanden en hun grootte controleren voor de aangemelde gebruiker (alleen lezen):

```powershell safe
Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Outlook" -Include *.ost,*.pst -Recurse -ErrorAction SilentlyContinue |
  Select-Object Name, @{Name='SizeGB';Expression={[math]::Round($_.Length / 1GB, 2)}}, LastWriteTime
```

Klassiek Outlook in veilige modus of met profielkeuze starten (alleen lezen / diagnose):

```cmd safe
outlook.exe /safe
outlook.exe /profiles
control.exe mlcfg32.cpl
```

Klassiek Outlook afsluiten en een beschadigd OST-bestand veilig hernoemen (wijzigt iets; alleen doen voor Exchange/Microsoft 365-accounts en pas nadat webmail is gecontroleerd):

```powershell change
Get-Process -Name OUTLOOK -ErrorAction SilentlyContinue | Stop-Process -Force
$ost = Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Outlook" -Filter "*.ost" | Select-Object -First 1
if ($ost) { Rename-Item -Path $ost.FullName -NewName ($ost.Name + ".old") }
```

## Parameters en schakelopties

| Commando / optie | Betekenis |
|---|---|
| `outlook.exe /safe` | Start klassiek Outlook zonder COM-invoegtoepassingen en zonder leesvenster-aanpassingen |
| `outlook.exe /profiles` | Opent bij het starten direct het dialoogvenster om een profiel te kiezen of aan te maken |
| `outlook.exe /cleanviews` | Zet aangepaste mapweergaven terug naar standaard (handig als mappen leeg lijken door een corrupt filter) |
| `outlook.exe /resetnavpane` | Herstelt het navigatievenster wanneer Outlook direct crasht bij starten |
| `control.exe mlcfg32.cpl` | Opent het klassieke Mail-profielbeheer rechtstreeks |
| `Resolve-DnsName -Type MX` | Vraagt de mailservers (MX-records) voor een domein op |

## Voorbeeld

Een medewerker op `WS-042` meldt dat Outlook sinds vanochtend geen nieuwe mail meer binnenhaalt en vastloopt. In webmail (`outlook.office.com`) komen e-mails wel binnen. De controle van de lokale OST-bestanden toont het volgende (voorbeelduitvoer):

```text output
Name                          SizeGB LastWriteTime
----                          ------ -------------
j.jansen@contoso.nl.ost        49.84 01-12-2026 09:14:22
```

Conclusie: het OST-bestand zit tegen de standaardlimiet van 50 GB aan (meestal door meerdere gedeelde postvakken die volledig mee-synchroniseren). Oplossing: in accountinstellingen het synchronisatieschuifje (bijv. 1 jaar) en *Gedeelde mappen downloaden* aanpassen, het oude `.ost`-bestand hernoemen naar `.old` en Outlook opnieuw laten opbouwen.

## Veelvoorkomende fouten

- **Een OST-bestand weggooien bij een IMAP-account met lokale mappen**: bij IMAP staan agenda en contactpersonen vaak in mappen met de toevoeging *(Alleen deze computer)*. Die staan niet op de server en gaan verloren als je het `.ost`-bestand weggooit zonder export. Hernoem altijd eerst naar `.old` en controleer het accounttype.
- **Verkeerde Outlook-versie troubleshooten**: proberen `mlcfg32.cpl` of `.ost`-herstel uit te voeren terwijl de gebruiker het nieuwe Outlook (`olk.exe`) gebruikt heeft geen effect op die app.
- **Auto-aanvulcache vergeten bij `550 5.1.1`**: na een wijziging of migratie kan een oud adres in de auto-aanvullijst een foutieve interne Exchange-verwijzing bevatten. Verwijder het voorgestelde adres met het kruisje en typ het e-mailadres opnieuw.
- **Gedeelde postvakken laten de OST vollopen**: als een gebruiker toegang heeft tot vijf grote gedeelde postvakken en *Gedeelde mappen downloaden* staat aan, groeit één OST-bestand snel richting 50 GB.

## Controle achteraf

- Outlook start zonder foutmeldingen en toont rechtsonder *Verbonden met: Microsoft Exchange* en *Alle mappen zijn bijgewerkt*.
- Een testmail verzenden naar een intern en (indien van toepassing) extern adres slaagt, en antwoorden komen direct binnen.
- Gedeelde postvakken, handtekeningen en eventuele benodigde invoegtoepassingen werken weer.
- Als een `.ost.old`-bestand is aangemaakt en alles is volledig gesynchroniseerd, ruim het oude `.ost.old`-bestand op om schijfruimte vrij te maken.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder nooit direct een `.ost`- of `.pst`-bestand zonder eerst te controleren of het om Exchange/Microsoft 365 gaat en of alle mail in webmail aanwezig is. Hernoem liever eerst naar `.old`.

> [!TIP] Test altijd als eerste stap in webmail. Daarmee halveer je direct de zoekruimte tussen server/account en lokale client.

---
id: microsoft-teams-audio-video-diagnosepad
title: Microsoft Teams audio- en videoproblemen: diagnosepad
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Stapsgewijs diagnosepad voor microfoon-, luidspreker-, webcam- en verbindingsproblemen in Microsoft Teams op Windows, inclusief privacyrechten, cache legen en UDP-poorten.
kind: troubleshooting
platform: Windows 10/11; Microsoft Teams (nieuw)
version: Microsoft Teams (nieuw, MSIX-app) op Windows 10 22H2 / Windows 11 23H2+
difficulty: beginner
tech: [Microsoft Teams, Windows, PowerShell, Audio/Video, Netwerk]
tags: [teams, microsoft teams, audio, video, microfoon, microphone, webcam, camera, headset, geluid werkt niet, geen geluid, camera werkt niet, teams cache, udp 3478, bluetooth, hands-free, privacy-instellingen, apparaatbeheer, echo, haperend beeld, call quality]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [geen-internet-diagnosepad, wifi-problemen-diagnosepad, vpn-problemen-diagnosepad, systeeminformatie-drivers, oplossing-documenteren-escaleren, trage-pc-diagnosepad]
rights: Standaardgebruiker voor apparaatkeuze, webtest en Teams-cache legen; Administrator nodig voor Windows Audio-service herstarten, drivers en firewallcontrole
status: general
errorcodes: [We couldn't find a microphone, Camera unavailable, Bad network quality]
source: Microsoft Learn - Microsoft Teams documentatie | https://learn.microsoft.com/en-us/microsoftteams/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Clear Teams cache | https://learn.microsoft.com/en-us/microsoftteams/troubleshoot/teams-administration/clear-teams-cache | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Prepare your organization's network for Teams | https://learn.microsoft.com/en-us/microsoftteams/prepare-network | official | niet live gecontroleerd (2026-12)
---

## Doel

Systematisch achterhalen waarom geluid, microfoon, camera of gesprekskwaliteit in Microsoft Teams niet werkt. Audio- en videoproblemen hebben vier mogelijke lagen: hardware/aansluiting, Windows-rechten en drivers, de Teams-app zelf, of netwerk/VPN. Door die lagen gescheiden te testen vind je de oorzaak zonder lukraak opnieuw te installeren.

## Wanneer gebruik je dit?

- Collega's horen de gebruiker niet, of de gebruiker hoort niets tijdens een Teams-vergadering.
- De webcam blijft zwart, geeft een foutmelding (*Camera niet beschikbaar*) of wordt niet herkend.
- Geluid klinkt blikkerig, hapert of heeft een sterke echo.
- Tijdens een gesprek verschijnt de melding over slechte netwerkkwaliteit of bevriest het beeld herhaaldelijk.

## Overzicht van probleemlagen

| Laag | Typisch symptoom | Eerste controle |
|---|---|---|
| Hardware / USB / Bluetooth | Apparaat helemaal niet zichtbaar, of plots uitgevallen | Fysieke mute-knop, cameraschuifje, andere USB-poort zonder dock |
| Windows-privacy & OS | Apparaat zichtbaar, maar elke app ziet zwart beeld of geen input | Instellingen -> Privacy en beveiliging -> Camera / Microfoon |
| Teams-app & cache | Werkt wel in Windows/browser, niet in Teams-desktopapp | Apparaatkeuze in Teams, testgesprek, Teams-cache legen |
| Netwerk & VPN | Wel beeld/geluid lokaal, maar robotstem, vertraging of uitval | Bekabeld testen, VPN controleren, TCP 443 en UDP 3478-3481 |

## Diagnosepad

Werk de stappen in volgorde af; stop zodra de oorzaak gevonden en opgelost is.

1. **Controleer fysieke schakelaars en aansluitingen**:
   - Staat de fysieke mute-knop op de headsetkabel, op de headset zelf of op het toetsenbord aan?
   - Zit het cameraschuifje voor de laptopwebcam dicht of is de camera uitgeschakeld met een `Fn`-sneltoets?
   - Is een USB-headset of -webcam via een dockingstation aangesloten? Test rechtstreeks op een USB-poort van de laptop.
   - Werkt het apparaat hierna? Ja -> ga naar Controle achteraf. Nee -> ga naar stap 2.
2. **Test de hardware buiten Teams**: open in Windows **Instellingen -> Systeem -> Geluid** (spreek in de microfoon en controleer de invoersterkte) en de Windows-app **Camera**.
   - Werkt het apparaat ook buiten Teams **niet**? -> De oorzaak zit op hardware-, privacy- of driverniveau: ga naar stap 3 en stap 4.
   - Werkt het buiten Teams **wel**? -> Hardware en driver werken; ga naar stap 5.
3. **Controleer Windows-privacyrechten**: ga naar **Instellingen -> Privacy en beveiliging -> Microfoon** en **Camera**.
   - Staat *Toegang tot microfoon/camera* aan?
   - Staat *Apps toegang geven* én *Bureaublad-apps toegang geven* aan?
   - Zo niet: schakel dit in (indien geblokkeerd door bedrijfsbeleid/GPO, noteer dit en escaleer naar werkplekbeheer). Test opnieuw.
4. **Controleer apparaatstatus, drivers en Windows Audio-service**:
   - Gebruik PowerShell (`Get-PnpDevice`) of Apparaatbeheer om te zien of het audioapparaat of de camera de status `Error`, `Degraded` of `Disabled` heeft.
   - Controleer of de services `Audiosrv` en `AudioEndpointBuilder` actief zijn.
   - Controleer of een andere applicatie (Zoom, Webex, tweede browservenster) de camera bezet houdt: een webcam kan op Windows doorgaans maar door één app tegelijk gebruikt worden.
   - Werk bij een foutstatus de driver bij via Windows Update of de leverancierstool (bijv. voor dockingstation/audiochip) en herstart.
5. **Controleer apparaatinstellingen in Microsoft Teams**: ga in Teams naar **Instellingen (drie puntjes) -> Apparaten**.
   - Selecteer expliciet de juiste **Luidspreker**, **Microfoon** en **Camera** (niet alleen *Standaard* als er ook een monitor of dockingstation als audioapparaat wordt gezien).
   - Let op bij Bluetooth-headsets: Windows toont vaak twee profielen (*Stereo* alleen voor luisteren, *Hands-Free* voor bellen met microfoon). Kies bij bellen hetzelfde Bluetooth-apparaat voor zowel luidspreker als microfoon.
   - Klik op **Testgesprek maken** om luidspreker, microfoon en camera in één keer te testen.
6. **Test Teams in de browser (Edge of Chrome)**: open `https://teams.microsoft.com`, sta microfoon/camera toe in de browser en doe een korte testoproep.
   - Werkt audio/video in de browser **wel**, maar in de desktopapp **niet**? -> De Teams-desktopapp of cache is beschadigd: ga naar stap 7.
   - Werkt het in de browser ook **niet** (vooral bij haperend geluid/beeld)? -> Ga naar stap 8.
7. **Leeg de cache van het nieuwe Microsoft Teams**: sluit Teams volledig af (ook in het systeemvak), leeg de cachemap of kies via **Instellingen -> Apps -> Geïnstalleerde apps -> Microsoft Teams -> Geavanceerde opties -> Herstellen** (of **Opnieuw instellen**). Start Teams opnieuw en meld aan.
8. **Controleer netwerk, VPN en mediapoorten (bij haperend geluid/beeld)**:
   - Laat de gebruiker testen op een bekabelde verbinding of direct naast het access point om zwakke wifi uit te sluiten.
   - Test indien toegestaan het verschil met en zonder bedrijfs-VPN: Teams-verkeer door een krappe full-tunnel VPN geeft veel extra vertraging en pakketverlies.
   - Controleer of uitgaand verkeer naar Microsoft Teams niet geblokkeerd wordt (TCP 443 voor signalering; **UDP 3478-3481** voor realtime audio/video). Als UDP geblokkeerd is valt Teams terug op TCP, wat merkbaar haperend geluid en vertraging geeft.

> [!VERIFIEER] Het exacte cachepad `%LOCALAPPDATA%\Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams` geldt voor het nieuwe Microsoft Teams (MSIX) op Windows 10/11. Controleer op het systeem of deze map bestaat voordat je de inhoud verwijdert; het oude klassieke Teams gebruikte `%APPDATA%\Microsoft\Teams`.

## Commando's

Audio-, videoapparaten en de Windows Audio-services controleren (alleen lezen):

```powershell safe
Get-PnpDevice -Class AudioEndpoint, Camera, Media |
  Select-Object Status, Class, FriendlyName |
  Format-Table -AutoSize

Get-Service -Name Audiosrv, AudioEndpointBuilder |
  Format-Table Name, Status, StartType -AutoSize
```

Bereikbaarheid van Teams-signalering (TCP 443) en lokale firewallregels voor Teams bekijken (alleen lezen):

```powershell safe
Test-NetConnection -ComputerName teams.microsoft.com -Port 443
Get-NetFirewallRule -DisplayName "*Teams*" -ErrorAction SilentlyContinue |
  Select-Object DisplayName, Enabled, Action, Direction, Profile
```

Windows Audio-service herstarten wanneer geluid systeembreed vastloopt (wijzigt iets, admin vereist):

```powershell change admin
Restart-Service -Name Audiosrv -Force
```

Nieuw Microsoft Teams volledig afsluiten en de lokale cache legen (wijzigt iets; gebruiker moet daarna mogelijk opnieuw aanmelden):

```powershell change
Get-Process -Name ms-teams -ErrorAction SilentlyContinue | Stop-Process -Force
$cachePath = "$env:LOCALAPPDATA\Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams"
if (Test-Path $cachePath) {
    Remove-Item -Path "$cachePath\*" -Recurse -Force
}
```

## Parameters en onderdelen

| Onderdeel | Betekenis |
|---|---|
| `Get-PnpDevice -Class AudioEndpoint, Camera, Media` | Toont herkende microfoons, luidsprekers, webcams en audiocontrollers met status (`OK`, `Error`, `Unknown`) |
| `Audiosrv` | Windows Audio-service; zonder deze service werkt geen enkele audio-invoer of -uitvoer |
| `AudioEndpointBuilder` | Beheert audio-eindpunten voor Windows Audio |
| `ms-teams` | Procesnaam van het nieuwe Microsoft Teams op Windows |
| `UDP 3478-3481` | Standaard UDP-poorten voor realtime media (audio, video en schermdeling) in Microsoft Teams |

## Voorbeeld

Een gebruiker op `WS-042` meldt dat de webcam het in Teams niet doet en zwart blijft. Controle met `Get-PnpDevice` geeft de volgende uitvoer (voorbeelduitvoer):

```text output
Status Class         FriendlyName
------ -----         ------------
OK     AudioEndpoint Headset Microphone (Jabra Evolve2 40)
OK     AudioEndpoint Headset Earphone (Jabra Evolve2 40)
Error  Camera        Integrated Webcam
```

Conclusie: het probleem zit niet in Teams, maar op Windows-/driverniveau (`Status: Error` op `Integrated Webcam`). Vervolgactie: in Apparaatbeheer de foutcode van het apparaat bekijken, de cameradriver herinstalleren of bijwerken en de laptop herstarten.

## Veelvoorkomende fouten

- **Dockingstation-audio of monitor als standaardapparaat**: na het aankoppelen aan een USB-C-dock of HDMI-monitor schakelt Windows het standaard uitvoerapparaat vaak over naar de monitor (zonder speakers). Controleer zowel Windows Geluidsinstellingen als Teams -> Apparaten.
- **Echo door twee open apparaten in dezelfde ruimte**: wanneer twee collega's in dezelfde kamer beiden hun laptopmicrofoon en -luidspreker aan hebben in dezelfde vergadering ontstaat rondzingen. Laat één persoon audio uitschakelen of gebruik headsets.
- **USB-bandbreedte op goedkope hubs**: een webcam en headset samen op een ongevoede USB-hub kunnen elkaars werking verstoren. Test altijd direct op de laptop.
- **Verkeerde Teams-cache legen**: het legen van `%APPDATA%\Microsoft\Teams` heeft geen effect meer op het nieuwe Teams (`ms-teams.exe`).
- **Exclusieve modus van Windows-audio**: als een andere app exclusieve controle over een microfoon neemt, krijgt Teams geen toegang. Dit kun je uitschakelen onder **Meer geluidsinstellingen -> Opnemen -> Eigenschappen -> Geavanceerd**.

## Controle achteraf

- Voer in Teams een **Testgesprek** uit en controleer dat de gebruiker zichzelf duidelijk terughoort en dat het camerabeeld direct verschijnt.
- Controleer tijdens een korte proefoproep met een collega of er geen echo, vertraging of pakketverlies optreedt.
- Vraag de gebruiker na het heraankoppelen aan het dockingstation nog een keer te controleren of het gewenste voorkeursapparaat geselecteerd blijft.

## Waarschuwingen

> [!TIP] Bij structurele kwaliteitsproblemen tijdens vergaderingen kan een Teams-beheerder in het Teams Admin Center de Call Quality Dashboard-gegevens (jitter, packet loss, round-trip time) nakijken. Noteer daarom altijd de exacte datum, het tijdstip en de deelnemende gebruiker in het ticket.

> [!INFO] Teams-logboeken kunnen bij escalatie handig zijn; de exacte manier om diagnostische logs te verzamelen verschilt soms per build van het nieuwe Teams. Controleer in het menu onder het systeemvakicoon van Teams of de optie *Logbestanden verzamelen* beschikbaar is.

---
id: schijf-vol-windows-diagnosepad
title: Schijf vol op Windows (C:-schijf): diagnosepad
category: servicedesk
subcategory: Prestaties en opslag
description: Stapsgewijs diagnosepad voor een volle C:-schijf op Windows 10/11 en Windows Server: veilig ruimte meten, grootverbruikers vinden en opschonen zonder systeem- of gebruikersdata te beschadigen.
kind: troubleshooting
platform: Windows 10/11; Windows Server 2019/2022
version: Windows 10 22H2, Windows 11 23H2+, Windows Server 2019/2022
difficulty: beginner
tech: [Windows, PowerShell, DISM, NTFS, Storage]
tags: [schijf vol, c-schijf vol, disk full, weinig schijfruimte, low disk space, opschonen, cleanmgr, winsxs, dism, component store, temp, softwaredistribution, pagefile, hiberfil, shadow copies, vss, schijfruimte, opslag, get-volume, 0x80070070, opslaginzicht]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [trage-pc-diagnosepad, windows-diskpart-schijfbeheer, windows-update-fouten-diagnosepad, wsrv-troubleshoot-sfc-dism-component-store, linux-diagnosepad-disk-full, oplossing-documenteren-escaleren]
rights: Standaardgebruiker voor controle van eigen mappen en Opslaginzicht; Administrator nodig voor systeemmappen, DISM, schaduwkopieën en Windows Update-cache
status: official
errorcodes: [0x80070070, ERROR_DISK_FULL, Low Disk Space]
source: Microsoft Learn - Clean up the WinSxS folder | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/clean-up-the-winsxs-folder | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get-Volume | https://learn.microsoft.com/en-us/powershell/module/storage/get-volume | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - vssadmin | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/vssadmin | official | niet live gecontroleerd (2026-12)
---

## Doel

Snel en veilig achterhalen wat de `C:`-schijf op een Windows-werkplek of -server volschrijft, directe ruimte vrijmaken om storingen op te lossen, en voorkomen dat de schijf kort daarna opnieuw volloopt. De gouden regel: **eerst meten, dan pas gericht en via ondersteunde methoden opschonen**.

## Wanneer gebruik je dit?

- Windows toont de melding *Weinig schijfruimte* of de `C:`-balk in Verkenner is rood.
- Windows Updates of applicatie-installaties mislukken met foutcode `0x80070070` (`ERROR_DISK_FULL`).
- Outlook synchroniseert niet meer, bestanden kunnen niet worden opgeslagen of programma's crashen bij het schrijven van tijdelijke bestanden.
- Monitoring geeft een waarschuwing dat minder dan 10% schijfruimte vrij is op een server of werkplek.

## Veelvoorkomende grootverbruikers op C:

| Locatie / onderdeel | Wat staat hier? | Veilig opschonen? |
|---|---|---|
| `C:\Users\<naam>\Downloads` en OneDrive | Gebruikersbestanden, grote ISO's, offline OneDrive-mappen | Alleen in overleg met gebruiker; OneDrive op *Ruimte vrijmaken* zetten |
| `C:\Users` (oude profielen) | Profielen van vertrokken medewerkers op gedeelde pc's | Ja, via **Systeemeigenschappen -> Gebruikersprofielen** (niet handmatig verwijderen!) |
| `%TEMP%` en `C:\Windows\Temp` | Tijdelijke bestanden van apps en installaties | Ja, via Opslaginzicht, `cleanmgr` of veilig verwijderen van oude bestanden |
| `C:\Windows\SoftwareDistribution\Download` | Gedownloade Windows Update-installatiebestanden | Ja, nadat de `wuauserv`-service gestopt is (of via Schijfopruiming) |
| `C:\Windows\WinSxS` | Windows Component Store (updates en systeemonderdelen) | **Nooit handmatig verwijderen**; uitsluitend via `DISM /StartComponentCleanup` |
| `C:\Windows\Logs\CBS` en `C:\inetpub\logs` | Systeem- en webserverlogs die onbeperkt kunnen groeien | Alleen oude logbestanden archiveren/opschonen en oorzaak aanpakken |
| `C:\hiberfil.sys` en `C:\pagefile.sys` | Sluimerstandbestand en virtueel geheugen | Systeembestanden; `pagefile.sys` nooit uitschakelen |
| `System Volume Information` | Schaduwkopieën (VSS) en systeemherstelpunten | Bekijken en begrenzen via `vssadmin` of Systeembeveiliging |

## Diagnosepad

Werk de stappen in volgorde af en noteer steeds hoeveel GB vrij is.

1. **Meet de vrije ruimte op alle volumes**: draai `Get-Volume`.
   - Richtlijn: minder dan 10% of minder dan 15 GB vrij op `C:` geeft risico op update- en applicatiefouten.
   - Controleer direct of alleen `C:` vol is of ook andere partities.
2. **Breng de top-mappen op `C:` in kaart**: bereken per hoofdmap (`C:\Users`, `C:\Windows`, `C:\ProgramData`, `C:\Program Files`, `C:\inetpub`) hoeveel GB deze inneemt, en zoek bestanden groter dan 500 MB.
   - Zit het grootste verbruik in `C:\Users`? -> Ga naar stap 3.
   - Zit het grootste verbruik in `C:\Windows` of `C:\ProgramData`? -> Ga naar stap 4 en 5.
   - Is het totale gebruik van zichtbare mappen veel lager dan de gebruikte schijfruimte? -> Kijk naar verborgen systeembestanden en VSS-schaduwkopieën in stap 6.
3. **Controleer gebruikersprofielen, Prullenbak en OneDrive**:
   - Controleer of de Prullenbak vol zit en of er grote bestanden in `Downloads` staan (altijd eerst overleggen met de gebruiker).
   - Controleer of OneDrive-mappen lokaal zijn vastgezet: met *Bestanden op aanvraag* (*Files On-Demand*) kun je via rechtsklik -> **Ruimte vrijmaken** lokale kopieën terugzetten naar cloud-only zonder dataverlies.
   - Staan er oude profielen van medewerkers die niet meer op deze pc werken? Verwijder deze netjes via **Geavanceerde systeeminstellingen -> Gebruikersprofielen -> Instellingen** (of GPO/Intune-beleid voor inactieve profielen).
4. **Gebruik eerst de ingebouwde Windows-opruiming**:
   - Op Windows 10/11: **Instellingen -> Systeem -> Opslag -> Tijdelijke bestanden** (of **Opslaginzicht** / *Storage Sense*).
   - Of klassieke Schijfopruiming (`cleanmgr`) als Administrator: vink onder andere *Windows Update opschonen*, *Tijdelijke bestanden* en *Prullenbak* aan.
   - Ruim eventueel handmatig oude bestanden in `C:\Windows\Temp` op (bestanden die in gebruik zijn worden overgeslagen).
5. **Analyseer en verklein de Windows Component Store (`WinSxS`)**:
   - Voer `dism /Online /Cleanup-Image /AnalyzeComponentStore` uit.
   - Geeft de uitvoer *Component Store Cleanup Recommended: Yes* aan? -> Voer `dism /Online /Cleanup-Image /StartComponentCleanup` uit.
   - Controleer ook of `C:\Windows\MEMORY.DMP` of grote logbestanden in `C:\Windows\Logs\CBS` ruimte innemen.
6. **Controleer schaduwkopieën (VSS), `hiberfil.sys` en `pagefile.sys`**:
   - Draai `vssadmin list shadowstorage` als Administrator. Neemt schaduwopslag tientallen gigabytes in? Beperk de maximale grootte via Systeembeveiliging of `vssadmin resize shadowstorage` (let op op servers met geplande VSS-snapshots: overleg eerst met de serverbeheerder!).
   - Op een server of vaste desktop waar sluimerstand niet gebruikt wordt, neemt `hiberfil.sys` vaak een groot deel van het RAM-formaat in (uitschakelen via `powercfg /h off` schakelt echter ook *Snel opstarten* uit).
7. **Controleer op blijvende groei (ontspoorde logging of crashloop)**:
   - Meet na 10 tot 15 minuten opnieuw met `Get-Volume`. Daalt de vrije ruimte weer snel?
   - Zoek recent gewijzigde grote bestanden (bijv. laatste 24 uur): vaak schrijft een webserver (`C:\inetpub\logs`), database, antivirusagent of crashende Windows-service continu logs of crashdumps weg. Los de oorzaak op en stel logrotatie in.
8. **Structurele maatregel beoordelen**: blijft de schijf ondanks opschonen structureel boven de 85% vol (bijvoorbeeld een te krappe 60 GB systeemschijf van een VM)? Plan een schijfuitbreiding (zie `windows-diskpart-schijfbeheer`) of verplaats applicatiedata naar een aparte datapartitie.

## Commando's

Vrije ruimte per volume overzichtelijk in GB opvragen (alleen lezen):

```powershell safe
Get-Volume | Where-Object { $_.DriveLetter } |
  Select-Object DriveLetter, FileSystemLabel,
    @{Name='TotalGB';Expression={[math]::Round($_.Size / 1GB, 2)}},
    @{Name='FreeGB';Expression={[math]::Round($_.SizeRemaining / 1GB, 2)}},
    @{Name='FreePct';Expression={[math]::Round(($_.SizeRemaining / $_.Size) * 100, 1)}} |
  Format-Table -AutoSize
```

Grootste submappen op `C:\` en bestanden groter dan 500 MB opsporen (alleen lezen, admin vereist om alle systeem- en gebruikersmappen mee te tellen):

```powershell safe admin
Get-ChildItem -Path C:\ -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
  $sum = (Get-ChildItem -Path $_.FullName -File -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
  [PSCustomObject]@{ Folder = $_.FullName; SizeGB = [math]::Round($sum / 1GB, 2) }
} | Sort-Object SizeGB -Descending | Format-Table -AutoSize

Get-ChildItem -Path C:\ -File -Recurse -Force -ErrorAction SilentlyContinue |
  Where-Object { $_.Length -gt 500MB } |
  Sort-Object Length -Descending |
  Select-Object -First 15 FullName, @{Name='SizeGB';Expression={[math]::Round($_.Length / 1GB, 2)}}, LastWriteTime |
  Format-Table -AutoSize
```

Windows Component Store (`WinSxS`) en VSS-schaduwkopieën analyseren (alleen lezen, admin vereist):

```cmd safe admin
dism /Online /Cleanup-Image /AnalyzeComponentStore
vssadmin list shadowstorage
```

Component Store veilig opschonen met DISM (wijzigt iets, admin vereist):

```cmd change admin
dism /Online /Cleanup-Image /StartComponentCleanup
```

Schijfopruiming starten en oude tijdelijke bestanden uit `C:\Windows\Temp` ouder dan 7 dagen opschonen (wijzigt iets, admin vereist):

```powershell change admin
Start-Process cleanmgr.exe
Get-ChildItem -Path C:\Windows\Temp -Force -ErrorAction SilentlyContinue |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-7) } |
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
```

## Parameters

| Commando / optie | Betekenis |
|---|---|
| `Get-Volume` | Toont grootte, vrije ruimte en bestandssysteem van alle volumes |
| `Get-ChildItem -Force` | Neemt ook verborgen en systeembestanden mee (zoals `hiberfil.sys` en `ProgramData`) |
| `dism /AnalyzeComponentStore` | Berekent de echte grootte van `WinSxS` en adviseert of opschonen zinvol is |
| `dism /StartComponentCleanup` | Verwijdert veilig verouderde versies van componenten in `WinSxS` |
| `vssadmin list shadowstorage` | Toont hoeveel schijfruimte schaduwkopieën (VSS) innemen en wat het ingestelde maximum is |

## Voorbeeld

Op werkplek `WS-042` mislukt een Windows Update met foutcode `0x80070070`. `Get-Volume` en `dism /AnalyzeComponentStore` geven de volgende uitvoer (voorbeelduitvoer):

```text output
DriveLetter FileSystemLabel TotalGB FreeGB FreePct
----------- --------------- ------- ------ -------
C           Windows          237.45   3.12     1.3

Deployment Image Servicing and Management tool
Windows Explorer Reported Size of Component Store : 14.82 GB
Actual Size of Component Store : 14.21 GB
Backups and Disabled Features : 6.45 GB
Component Store Cleanup Recommended : Yes
```

Na het uitvoeren van `dism /Online /Cleanup-Image /StartComponentCleanup`, het opschonen van `C:\Windows\Temp` en het omzetten van een grote lokale OneDrive-map naar *Ruimte vrijmaken*, groeit de vrije ruimte op `C:` weer naar 38,4 GB (16,2%).

## Veelvoorkomende fouten

- **Handmatig bestanden verwijderen uit `C:\Windows\WinSxS`**: hierdoor raakt Windows ernstig beschadigd en werken updates of rollen niet meer. Gebruik uitsluitend `DISM`.
- **Een gebruikersmap direct uit `C:\Users` weggooien in Verkenner**: het register in `ProfileList` blijft dan naar een niet-bestaande map verwijzen, waardoor die gebruiker bij opnieuw aanmelden een tijdelijk profiel krijgt. Verwijder oude profielen altijd via Systeemeigenschappen.
- **`/ResetBase` blind toevoegen aan `StartComponentCleanup`**: met `/ResetBase` win je soms extra ruimte, maar eerder geïnstalleerde updates kunnen daarna niet meer worden gede-installeerd. Doe dit alleen als het systeem stabiel draait.
- **`pagefile.sys` volledig uitschakelen**: dit spaart enkele GB's uit maar veroorzaakt geheugentekorten bij piekbelasting en voorkomt dat Windows crashdumps kan wegschrijven.
- **Alleen symptomen opruimen op een server**: als IIS- of applicatielogs de schijf vullen en je alleen bestanden verwijdert zonder logrotatie in te stellen, staat de schijf volgende week weer vol.

## Controle achteraf

- Draai opnieuw `Get-Volume` en controleer dat minstens 10-15% (of minimaal 15-20 GB op een werkplek) vrij is.
- Controleer na 15 minuten opnieuw of de vrije ruimte stabiel blijft en niet direct weer wegloopt.
- Herhaal de mislukte handeling (bijvoorbeeld Windows Update of het openen van Outlook) en leg de oorzaak plus vrijgemaakte ruimte vast in het ticket.

## Waarschuwingen

> [!GEVAAR] Verwijder nooit willekeurig bestanden uit `C:\Windows\System32`, `C:\Windows\WinSxS` of `C:\Windows\Installer`. Beschadiging van deze mappen maakt het besturingssysteem of geïnstalleerde applicaties onherstelbaar of onmogelijk bij te werken.

> [!WAARSCHUWING] Verwijder op een werkplek nooit bestanden uit een gebruikersprofiel (`Desktop`, `Documents`, `Downloads`) zonder uitdrukkelijke toestemming van de gebruiker of eigenaar.

> [!TIP] Op Windows 10/11 kun je **Opslaginzicht** (*Storage Sense*) inschakelen zodat Windows automatisch periodiek tijdelijke bestanden en oude items uit de Prullenbak opschoont.

---
id: windows-update-fouten-diagnosepad
title: Windows Update-fouten: diagnosepad
category: servicedesk
subcategory: Updates en systeemonderhoud
description: Stapsgewijs diagnosepad voor vastlopende of mislukkende Windows Updates (0x80070002, 0x800f081f, 0x8024402f, 0x80070070), van schijfruimte en WSUS-beleid tot SoftwareDistribution-reset en DISM/SFC.
kind: troubleshooting
platform: Windows 10/11; Windows Server 2019/2022
version: Windows 10 22H2, Windows 11 23H2+, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Update, PowerShell, DISM, SFC, WSUS]
tags: [windows update, update fout, windows update werkt niet, 0x80070002, 0x80070070, 0x800f081f, 0x800f0922, 0x8024402f, 0x800705b4, wuauserv, bits, cryptsvc, softwaredistribution, catroot2, get-windowsupdatelog, wsus, dism, sfc, patch, kb]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [windows-update-hotfix-wusa, wsrv-troubleshoot-sfc-dism-component-store, windows-foutcodes-hresult-win32, schijf-vol-windows-diagnosepad, wsus-groepen-goedkeuringen-gpo, patchmanagement-procedure]
rights: Administrator nodig voor services beheren, SoftwareDistribution/catroot2 resetten, DISM/SFC en Windows Update-logboek genereren
status: official
errorcodes: [0x80070002, 0x80070070, 0x800f081f, 0x800f0922, 0x8024402f, 0x800705b4]
source: Microsoft Learn - Windows Client troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/windows-client/ | unverified | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get-WindowsUpdateLog | https://learn.microsoft.com/en-us/powershell/module/windowsupdate/get-windowsupdatelog | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Repair a Windows Image (DISM) | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/repair-a-windows-image | official | niet live gecontroleerd (2026-12)
---

## Doel

Systematisch achterhalen waarom Windows Updates niet zoeken, niet downloaden of mislukken tijdens installatie, en het probleem verhelpen zonder direct opnieuw te installeren. Door eerst foutcode, vrije schijfruimte en centraal updatebeleid (WSUS/Intune) te controleren voorkom je zinloze resets op beheerde systemen.

## Wanneer gebruik je dit?

- Windows Update meldt herhaaldelijk een foutcode (zoals `0x80070002`, `0x800f081f`, `0x800f0922` of `0x8024402f`).
- Een beveiligingsupdate blijft hangen op een vast percentage of wordt na herstart steeds teruggedraaid (*Wijzigingen ongedaan maken*).
- Een werkplek of server meldt zich niet meer bij WSUS of blijft maanden achterlopen in patchrapportages.
- Een losse `.msu`-update via `wusa.exe` geeft een installatiefout.

## Veelvoorkomende Windows Update-foutcodes

| Foutcode | Technisch symbool | Betekenis en eerste richting |
|---|---|---|
| `0x80070002` | `ERROR_FILE_NOT_FOUND` | Ontbrekende of corrupte downloadbestanden in `SoftwareDistribution`; reset de updatecache |
| `0x80070070` | `ERROR_DISK_FULL` | Te weinig vrije ruimte op `C:`; volg eerst `schijf-vol-windows-diagnosepad` |
| `0x800f081f` | `CBS_E_SOURCE_MISSING` | Bronbestanden niet gevonden of beschadigde Component Store; draai DISM/SFC of controleer WSUS-bronbeleid |
| `0x800f0922` | `CBS_E_INSTALLERS_FAILED` | Verbindingsprobleem naar update-servers, volle systeemgereserveerde partitie of mislukt installatiescript |
| `0x8024402f` | `WU_E_PT_ECP_SUCCEEDED_WITH_ERRORS` | Verbinding met Windows Update of WSUS onderbroken (proxy, firewall, TLS-inspectie of WSUS onbereikbaar) |
| `0x800705b4` | `ERROR_TIMEOUT` | Time-out bij de updateservice of tijdens het scannen/installeren |

## Diagnosepad

Werk de stappen in volgorde af en noteer bij elke stap het KB-nummer en de exacte foutcode.

1. **Lees de exacte foutcode en het KB-nummer uit**: bekijk **Instellingen -> Windows Update -> Updategeschiedenis** en vraag recente fouten op uit het logboek `Microsoft-Windows-WindowsUpdateClient/Operational` (Event ID 20 = installatie mislukt).
   - Verwijst de foutcode direct naar schijfruimte (`0x80070070`)? -> Maak eerst ruimte vrij (stap 2).
   - Verwijst de foutcode naar verbinding (`0x8024402f`)? -> Controleer netwerk, proxy en WSUS (stap 2 en 3).
2. **Controleer basisvoorwaarden (ruimte, tijd en netwerk)**:
   - Minimaal 15-20 GB vrije ruimte op `C:` (bij `0x800f0922` ook de herstel-/systeemgereserveerde partitie controleren).
   - Controleer of datum en tijd kloppen (`Get-Date`); een verkeerde klok breekt TLS-verbindingen met Microsoft of WSUS.
   - Controleer internetverbinding of bereikbaarheid van de interne WSUS-server (`Test-NetConnection`).
3. **Controleer centraal updatebeleid (WSUS / GPO / Intune)**: lees de registersleutel `HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate` uit.
   - Staat `WUServer` ingesteld (bijvoorbeeld `https://srv-wsus01.contoso.local:8531`)? Dan haalt deze computer updates op bij WSUS. Controleer of die WSUS-server bereikbaar is en of de update daar is goedgekeurd.
   - Staat er geen WSUS-beleid ingesteld? Dan praat de client rechtstreeks met Microsoft Update. Ga naar stap 4.
4. **Controleer de vereiste Windows-services**: controleer of `wuauserv` (Windows Update), `bits` (Background Intelligent Transfer Service), `cryptsvc` (Cryptographic Services) en `TrustedInstaller` (Windows Modules Installer) niet op `Disabled` staan en normaal kunnen starten.
   - Is een service uitgeschakeld of crasht hij? -> Herstel opstarttype of zoek de oorzaak in het System-logboek (zie `service-start-niet-diagnosepad`).
   - Services in orde? -> Ga naar stap 5.
5. **Reset de lokale Windows Update-cache (`SoftwareDistribution` en `catroot2`)**: stop `wuauserv`, `bits` en `cryptsvc`, hernoem `C:\Windows\SoftwareDistribution` naar `SoftwareDistribution.bak` en `C:\Windows\System32\catroot2` naar `catroot2.bak`, en start de services opnieuw. Test daarna opnieuw zoeken naar updates.
   - Slaagt de update nu? Ja -> ruim na controle de `.bak`-mappen op en ga naar Controle achteraf. Nee -> ga naar stap 6.
6. **Herstel de Component Store en systeembestanden (DISM en SFC)**: draai als Administrator eerst `DISM /Online /Cleanup-Image /RestoreHealth` en daarna `sfc /scannow`, herstart het systeem en probeer de update opnieuw. Dit is vooral effectief bij `0x800f081f` en `0x80070002`.
7. **Analyseer de gedetailleerde logboeken (`WindowsUpdate.log` en `CBS.log`)**: op Windows 10/11 en Server 2019/2022 staan update-events in ETW-formaat; zet ze leesbaar om met `Get-WindowsUpdateLog`. Controleer bij installatiefouten ook de laatste foutregels in `C:\Windows\Logs\CBS\CBS.log` (zoek op `Error` of de hex-foutcode).
8. **Test een losse installatie via Microsoft Update Catalog of escaleer**: download bij aanhoudend falen van één specifieke cumulatieve update het juiste `.msu`-pakket (let op architectuur x64/ARM64 en Windows-build) en installeer met `wusa.exe`. Lukt ook dat niet, escaleer dan naar systeembeheer met het KB-nummer, foutcode, WSUS-status, `WindowsUpdate.log` en relevante regels uit `CBS.log`.

## Commando's

Services, WSUS-beleid en recente Windows Update-fouten controleren (alleen lezen, admin aanbevolen):

```powershell safe admin
Get-Service -Name wuauserv, bits, cryptsvc, TrustedInstaller |
  Format-Table Name, Status, StartType -AutoSize

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate' -ErrorAction SilentlyContinue |
  Select-Object WUServer, WUStatusServer

Get-WinEvent -LogName 'Microsoft-Windows-WindowsUpdateClient/Operational' -MaxEvents 15 |
  Where-Object { $_.Id -in 20, 25 } |
  Select-Object TimeCreated, Id, Message | Format-List
```

Windows Update-componenten veilig resetten door de cachemappen te hernoemen (wijzigt iets, admin vereist):

```cmd change admin
net stop wuauserv
net stop bits
net stop cryptsvc
ren C:\Windows\SoftwareDistribution SoftwareDistribution.bak
ren C:\Windows\System32\catroot2 catroot2.bak
net start cryptsvc
net start bits
net start wuauserv
```

Component Store en systeembestanden controleren en herstellen (wijzigt iets, admin vereist):

```cmd change admin
DISM /Online /Cleanup-Image /RestoreHealth
sfc /scannow
```

Leesbaar Windows Update-logboek genereren en laatste fouten uit `CBS.log` filteren (schrijft een logbestand, admin vereist):

```powershell change admin
New-Item -Path C:\Temp -ItemType Directory -Force | Out-Null
Get-WindowsUpdateLog -LogPath C:\Temp\WindowsUpdate.log
Select-String -Path C:\Windows\Logs\CBS\CBS.log -Pattern "0x800f|Error" | Select-Object -Last 20
```

## Parameters en onderdelen

| Onderdeel | Betekenis |
|---|---|
| `wuauserv` / `bits` / `cryptsvc` | Kernservices voor detectie, downloaden en handtekeningcontrole van Windows Updates |
| `C:\Windows\SoftwareDistribution` | Lokale cache met gedownloade updates en lokale updategeschiedenis |
| `C:\Windows\System32\catroot2` | Opslag van cryptografische catalogushandtekeningen waarmee Windows updatepakketten verifieert |
| `DISM /RestoreHealth` | Herstelt beschadigde pakketten in de Windows Component Store |
| `Get-WindowsUpdateLog` | Voegt ETW-tracebestanden samen tot één leesbaar tekstbestand |
| Event ID `20` / `25` | `20` = installatie van een update is mislukt; `25` = zoeken naar updates is mislukt |

## Voorbeeld

Op werkplek `WS-042` mislukt de maandelijkse cumulatieve update herhaaldelijk. Het uitlezen van het update-logboek toont (voorbeelduitvoer):

```text output
TimeCreated : 01-12-2026 08:41:12
Id          : 20
Message     : Installation Failure: Windows failed to install the following update
              with error 0x800F081F: 2026-11 Cumulative Update for Windows 11 (KB5000001).
```

Na het draaien van `DISM /Online /Cleanup-Image /RestoreHealth` (dat beschadigde bronbestanden herstelt), `sfc /scannow` en een herstart, installeert de update daarna zonder fouten.

## Veelvoorkomende fouten

- **Mappen hernoemen terwijl services nog draaien**: `ren SoftwareDistribution` faalt met *Toegang geweigerd* als `wuauserv` of `bits` nog actief is. Controleer met `sc query wuauserv` dat de service echt op `STOPPED` staat (soms herstart een geplande taak hem direct weer).
- **Vergeten dat de zichtbare updategeschiedenis leeg raakt**: na het hernoemen van `SoftwareDistribution` toont Instellingen tijdelijk geen oude updategeschiedenis meer. Al geïnstalleerde updates blijven echter gewoon geïnstalleerd en zichtbaar via `Get-HotFix`.
- **WSUS-beleid op een domein-pc handmatig wissen in het register**: bij de volgende `gpupdate` overschrijft de GPO dit direct weer. Verander WSUS-instellingen nooit zonder overleg met de serverbeheerder.
- **Onbetrouwbare ongedocumenteerde CLI-trucs**: commando's zoals `UsoClient StartScan` gedragen zich per Windows-versie wisselend en worden niet officieel ondersteund. Gebruik bij voorkeur Windows Instellingen, WSUS/Intune of `wusa.exe`.

> [!VERIFIEER] In omgevingen met WSUS kan `DISM /Online /Cleanup-Image /RestoreHealth` zelf ook met `0x800f081f` falen wanneer GPO directe toegang tot Windows Update voor optionele bronnen blokkeert. Controleer in dat geval of een lokale `install.wim` / `install.esd` als `/Source` nodig is of dat de GPO-instelling *Specify settings for optional component installation and component repair* is geconfigureerd.

## Controle achteraf

- Open **Instellingen -> Windows Update** en controleer dat zoeken en installeren zonder foutcode verloopt.
- Herstart het systeem als een update dat vereist en controleer via `Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5` dat de KB daadwerkelijk is geregistreerd.
- Verwijder na een geslaagde updateronde de tijdelijke mappen `SoftwareDistribution.bak` en `catroot2.bak` zodat ze geen onnodige schijfruimte bezet houden.

## Waarschuwingen

> [!WAARSCHUWING] Herstart een server nooit zonder onderhoudsvenster of overleg na het repareren of installeren van updates.

> [!TIP] Noteer altijd of één pc of een hele groep pc's dezelfde foutcode krijgt. Als tien werkplekken tegelijk `0x8024402f` melden, zoek dan eerst bij WSUS, proxy of firewall in plaats van op elke client apart te resetten.

---
id: certificaat-ssl-fouten-diagnosepad
title: Certificaat- en SSL/TLS-fouten: diagnosepad
category: servicedesk
subcategory: Beveiliging en certificaten
description: Stapsgewijs diagnosepad voor certificaatwaarschuwingen in browsers en applicaties (verlopen certificaat, onjuiste naam/SAN, ontbrekende keten, onbetrouwbare CA of verkeerde systeemklok).
kind: troubleshooting
platform: Windows 10/11; Windows Server; Linux
version: Moderne browsers (Edge, Chrome, Firefox), Windows 10/11, OpenSSL
difficulty: gemiddeld
tech: [TLS, SSL, X.509, PKI, PowerShell, OpenSSL]
tags: [certificaat, ssl, tls, https, certificaatfout, certificate error, ERR_CERT_DATE_INVALID, ERR_CERT_COMMON_NAME_INVALID, ERR_CERT_AUTHORITY_INVALID, ERR_CERT_REVOKED, SEC_ERROR_UNKNOWN_ISSUER, san, keten, chain, root ca, intermediate ca, certlm, certutil, openssl, systeemklok, ntp, hsts]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W1]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, adcs-enterprise-ca-concept-installatie, windows-time-w32tm-ntp-domein, dns-werkt-niet-diagnosepad, oplossing-documenteren-escaleren]
rights: Standaardgebruiker voor inspectie van browser- en gebruikerscertificaten; Administrator nodig voor machine-certificaatopslag (Cert:\LocalMachine), tijd synchroniseren en GPO-verversing
status: official
errorcodes: [ERR_CERT_DATE_INVALID, ERR_CERT_COMMON_NAME_INVALID, ERR_CERT_AUTHORITY_INVALID, ERR_CERT_REVOKED, SEC_ERROR_UNKNOWN_ISSUER]
source: OpenSSL - documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - certutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - w32tm | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/w32tm | official | niet live gecontroleerd (2026-12)
---

## Doel

Snel en veilig vaststellen waarom een browser, mailclient of applicatie een SSL/TLS-certificaat weigert. Een certificaatfout is een beveiligingswaarschuwing: onderzoek altijd eerst de oorzaak (klok, naam/SAN, vervaldatum, keten of proxy/captive portal) voordat iemand een uitzondering overweegt.

## Wanneer gebruik je dit?

- De browser toont *Je verbinding is niet privé* of *Waarschuwing: mogelijk beveiligingsrisico* met een `ERR_CERT_*`- of `SEC_ERROR_*`-code.
- Een interne webapplicatie, printerwebinterface, VPN-portal of Outlook geeft plots een certificaatmelding.
- PowerShell (`Invoke-RestMethod`), `curl` of een API-koppeling faalt met een TLS/SSL-handdruk- of vertrouwensfout.
- Na het verlengen van een certificaat werkt de website op sommige apparaten wel en op andere niet (vaak ontbrekende Intermediate CA).

## Veelvoorkomende certificaatfoutcodes

| Foutcode | Betekenis | Eerste controle |
|---|---|---|
| `ERR_CERT_DATE_INVALID` | Certificaat is verlopen of nog niet geldig | Controleer eerst systeemdatum/-tijd op de client, daarna *NotBefore* / *NotAfter* van het servercertificaat |
| `ERR_CERT_COMMON_NAME_INVALID` | Bezochte hostnaam staat niet in de Subject Alternative Name (SAN) | Controleer of de gebruiker de juiste FQDN gebruikt (geen IP-adres of korte naam) |
| `ERR_CERT_AUTHORITY_INVALID` | Uitgevende CA wordt niet vertrouwd door dit apparaat | Interne CA zonder uitgerolde Root CA, zelf-ondertekend certificaat, ontbrekende Intermediate CA, of SSL-inspectieproxy |
| `SEC_ERROR_UNKNOWN_ISSUER` | Firefox-variant van onbekende/onbetrouwbare uitgever | Controleer volledige keten én of Firefox de Windows-certificaatopslag gebruikt |
| `ERR_CERT_REVOKED` | Certificaat is ingetrokken door de CA (CRL/OCSP) | Stop direct met verbinden en escaleer: mogelijk sleutelcompromittering of foutieve vervanging |

## Diagnosepad

Werk de stappen in volgorde af en noteer steeds Subject/SAN, Issuer en geldigheidsdatum van het aangeboden certificaat.

1. **Lees de exacte foutcode en inspecteer het certificaat**: klik in de browser op het waarschuwingsicoon naast de adresbalk -> *Verbinding is niet beveiligd* -> *Certificaat is niet geldig* (of gebruik `openssl s_client`). Noteer:
   - **Uitgegeven aan (Subject / SAN)**
   - **Uitgegeven door (Issuer)**
   - **Geldig van / tot (NotBefore / NotAfter)**
2. **Controleer datum, tijd en tijdzone op de client**: draai `Get-Date` en `w32tm /query /status`.
   - Wijkt de klok van de laptop of VM af (bijvoorbeeld na een oude snapshot of lege CMOS-batterij)? -> Synchroniseer de tijd (`w32tm /resync /force`) en test opnieuw.
   - Klopt de tijd exact? -> Ga naar stap 3.
3. **Vergelijk de bezochte URL met de SAN-lijst van het certificaat**:
   - Opent de gebruiker `https://10.10.20.15` of `https://intranet` terwijl het certificaat alleen `intranet.contoso.nl` in de **Subject Alternative Name (SAN)** heeft staan? -> Gebruik de juiste FQDN (of vraag de beheerder een certificaat met de extra SAN uit te geven).
   - Klopt de hostnaam precies met een SAN-vermelding? -> Ga naar stap 4.
4. **Controleer de geldigheidsdatum van het servercertificaat**:
   - Is *NotAfter* verstreken? -> Het servercertificaat is verlopen. Escaleer naar de server- of applicatiebeheerder (vermeld servernaam, poort en vervaldatum) om het certificaat te vernieuwen en opnieuw te binden.
   - Is de datum geldig? -> Ga naar stap 5.
5. **Controleer de uitgever (Issuer) en volledige certificaatketen**:
   - **Zelf-ondertekend certificaat** (Subject = Issuer, bijv. op een printer of switch): standaard niet vertrouwd; controleer of er een certificaat van de interne CA (AD CS) geplaatst hoort te zijn.
   - **Interne Enterprise CA** (bijv. `Contoso-Root-CA`): controleer of het Root CA-certificaat aanwezig is in `Cert:\LocalMachine\Root` (Windows) of `/etc/ssl/certs` (Linux). Ontbreekt het op een domein-pc? Draai `gpupdate /force` of controleer Intune-certificaatprofielen. Gebruikt de gebruiker Firefox? Controleer of Firefox bedrijfs-rootcertificaten vertrouwt.
   - **Publieke CA maar toch `UNKNOWN_ISSUER` op sommige clients**: de server stuurt waarschijnlijk de **Intermediate CA** niet mee in de TLS-handdruk. Verifieer dit met `openssl s_client -showcerts` (er hoort meer dan één certificaat in de keten te staan).
   - **Onverwachte uitgever (hotel/trein-wifi of proxy/firewall)**: op openbare wifi kaapt een *captive portal* HTTPS-verkeer voordat je bent ingelogd; meld eerst aan op het portaal. Op kantoor kan een firewall/proxy met SSL-inspectie een eigen inspectiecertificaat uitgeven: controleer of het aangeboden certificaat echt van de eigen bedrijfsfirewall is.
6. **Controleer intrekking (CRL/OCSP) en DNS**: bij `ERR_CERT_REVOKED` of een onbekende servernaam controleer je met `Resolve-DnsName` of de URL wel naar het verwachte IP-adres verwijst (sluit DNS-kaping of verkeerd `hosts`-bestand uit) en test je indien beschikbaar een opgeslagen certificaat met `certutil -verify -urlfetch`.
7. **Test op een tweede apparaat of ander netwerk**:
   - Treedt de fout op **alle** apparaten op? -> Server-, certificaat- of ketenprobleem aan de serverkant.
   - Treedt de fout alleen op **één** werkplek op? -> Lokale klok, ontbrekende interne Root CA, lokale antivirus-HTTPS-scan of verouderde browser.
8. **Escaleer met volledige certificaatgegevens**: lever bij escalatie altijd URL, poort, foutcode, Subject/SAN, Issuer, vervaldatum, SHA-256-thumbprint en of het probleem op meerdere clients optreedt aan.

## Commando's

Systeemtijd, tijdsynchronisatie en lokale vertrouwde Root CA's controleren op Windows (alleen lezen):

```powershell safe
Get-Date
w32tm /query /status
Get-ChildItem -Path Cert:\LocalMachine\Root |
  Where-Object { $_.Subject -like "*Contoso*" } |
  Select-Object Subject, NotAfter, Thumbprint
```

Verlopen of bijna verlopen machinecertificaten op een Windows-server of werkplek opsporen (alleen lezen, admin aanbevolen):

```powershell safe admin
Get-ChildItem -Path Cert:\LocalMachine\My |
  Where-Object { $_.NotAfter -lt (Get-Date).AddDays(30) } |
  Select-Object Subject, Issuer, NotAfter, Thumbprint |
  Format-Table -AutoSize
```

Servercertificaat, SAN-namen en volledige keten van een HTTPS-site inspecteren met OpenSSL (alleen lezen; werkt op Linux en op Windows met OpenSSL/Git Bash):

```bash safe
openssl s_client -connect intranet.contoso.nl:443 -servername intranet.contoso.nl -showcerts </dev/null 2>/dev/null |
  openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

Opgeslagen certificaatbestand inclusief keten en CRL/OCSP-bereikbaarheid valideren op Windows (alleen lezen):

```cmd safe
certutil -verify -urlfetch C:\Temp\servercert.cer
```

Systeemklok opnieuw synchroniseren en groepsbeleid voor interne CA-certificaten verversen (wijzigt iets, admin vereist):

```cmd change admin
w32tm /resync /force
gpupdate /force
```

## Parameters

| Commando / optie | Betekenis |
|---|---|
| `openssl s_client -connect host:443` | Bouwt een TLS-verbinding op om het aangeboden servercertificaat te bekijken |
| `-servername host` | Stuurt SNI (*Server Name Indication*) mee; essentieel wanneer meerdere websites één IP-adres delen |
| `-showcerts` | Toont alle certificaten die de server meestuurt (leaf-certificaat plus Intermediate CA's) |
| `openssl x509 -ext subjectAltName` | Toont de exacte geldige hostnamen en IP-adressen in de SAN-extensie |
| `certutil -verify -urlfetch` | Controleert ketenopbouw en haalt AIA/CRL/OCSP-URL's op om intrekking te toetsen |
| `Cert:\LocalMachine\Root` | Windows-opslag voor vertrouwde basis-CA's (*Trusted Root Certification Authorities*) |

## Voorbeeld

Meerdere gebruikers melden `ERR_CERT_DATE_INVALID` op `https://intranet.contoso.nl`. De systeemtijd op de werkplekken klopt. Inspectie met `openssl` geeft het volgende (voorbeelduitvoer):

```text output
subject=CN = intranet.contoso.nl
issuer=CN = Contoso-Issuing-CA, DC = contoso, DC = local
notBefore=Nov 30 08:00:00 2025 GMT
notAfter=Nov 30 08:00:00 2026 GMT
X509v3 Subject Alternative Name:
    DNS:intranet.contoso.nl, DNS:intranet
```

Conclusie: het certificaat op de intranetserver is op 30 november 2026 verlopen (vandaag is 1 december 2026). De servicedesk kan dit niet op de client oplossen en escaleert met deze uitvoer naar de serverbeheerder om het certificaat op de webserver te vernieuwen.

## Veelvoorkomende fouten

- **Gebruikers adviseren om "gewoon door te klikken"**: bij sites met **HSTS** (HTTP Strict Transport Security) laat de browser doorklikken niet eens toe, en bij een echte aanval of verkeerd netwerk brengt doorklikken inloggegevens in gevaar.
- **Alleen Common Name (CN) invullen zonder SAN**: moderne browsers keuren een certificaat zonder geldige **Subject Alternative Name (SAN)** af met `ERR_CERT_COMMON_NAME_INVALID`, ook al staat de domeinnaam in `CN`.
- **Vergeten dat Firefox een eigen certificaatopslag heeft**: een interne Root CA uitgerold via GPO werkt direct in Edge en Chrome, maar pas in Firefox als bedrijfs-roots via beleid (of `security.enterprise_roots.enabled`) worden ingeschakeld.
- **Nieuw certificaat geïnstalleerd maar niet gebonden of dienst niet herladen**: op IIS, nginx of Apache wordt een nieuw certificaat pas actief nadat de binding is bijgewerkt of de webserver opnieuw is geladen.
- **Geen SNI meegeven bij `openssl s_client`**: zonder `-servername` krijg je op een reverse proxy of gedeelde server vaak het verkeerde standaardcertificaat terug, wat tot een foute diagnose leidt.

## Controle achteraf

- Open de URL in een schoon (of privé) browservenster en controleer dat het slotje zonder waarschuwing verschijnt.
- Controleer in de certificaatdetails dat de juiste nieuwe vervaldatum, SAN en volledige vertrouwensketen worden getoond.
- Controleer op zowel een domein-pc als (indien relevant) een mobiel apparaat of alternatieve browser zoals Firefox.

## Waarschuwingen

> [!GEVAAR] Installeer nooit een onbekend of zelf-ondertekend certificaat in *Vertrouwde basiscertificeringsinstanties* (`Cert:\LocalMachine\Root`) om een melding weg te krijgen. Daarmee geef je die sleutel vertrouwen voor elke website.

> [!WAARSCHUWING] Neem de melding `ERR_CERT_REVOKED` of een plotseling onbekende uitgever op een publieke website (zoals een bank of Microsoft 365) altijd serieus als mogelijk security-incident en meld dit volgens de incidentprocedure.

---
id: remote-desktop-rdp-problemen-diagnosepad
title: Remote Desktop (RDP) problemen: diagnosepad
category: servicedesk
subcategory: Verbinding op afstand
description: Stapsgewijs diagnosepad voor verbindings-, authenticatie-, NLA-, CredSSP- en licentiefouten bij Remote Desktop (RDP) naar Windows-clients en Windows Server.
kind: troubleshooting
platform: Windows 10/11; Windows Server 2019/2022
version: Windows 10/11 Pro/Enterprise, Windows Server 2019/2022
difficulty: gemiddeld
tech: [RDP, Windows, PowerShell, Firewall, NLA, Kerberos]
tags: [rdp, remote desktop, extern bureaublad, mstsc, poort 3389, nla, network level authentication, credssp, termservice, remote desktop users, kan geen verbinding maken, rdp werkt niet, externe verbinding, qwinsta, rds, licentie, firewall, 0x204]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [remote-desktop-inschakelen-gebruiken, rds-rollen-licenties-concept, vpn-problemen-diagnosepad, windows-firewall-regels, aanmelden-domeinverbinding-diagnosepad, test-netconnection]
rights: Standaardgebruiker voor netwerk- en poorttest vanaf de client; Administrator op het doelsysteem nodig voor TermService, firewallregels, groepslidmaatschap en RDP-logboeken
status: official
errorcodes: [CredSSP encryption oracle remediation, The remote computer requires NLA, 0x204, Logon type not granted, Maximum number of connections]
source: Microsoft Learn - Windows Server troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/windows-server/ | unverified | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - query session (qwinsta) | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/query-session | official | niet live gecontroleerd (2026-12)
---

## Doel

Systematisch vaststellen waarom een Remote Desktop-verbinding (`mstsc.exe`) naar een Windows-werkplek of -server niet tot stand komt of wordt geweigerd. Je splitst het probleem in twee hoofdvragen: **komt het netwerkverkeer aan op poort 3389?** en zo ja, **waarom wordt de aanmelding of sessie geweigerd?**

## Wanneer gebruik je dit?

- `mstsc.exe` meldt *Extern bureaublad kan geen verbinding maken met de externe computer* (of op macOS/mobiel foutcode `0x204`).
- De verbinding bereikt de server wel, maar stopt op aanmelden, **Network Level Authentication (NLA)**, **CredSSP** of *Toegang geweigerd* / *Logon type not granted*.
- Een gebruiker kan geen sessie openen omdat het maximum aantal sessies is bereikt of een RDS-licentiefout optreedt.
- Een RDP-sessie blijft hangen op een zwart scherm of bevriest kort na aanmelden.

## Overzicht van RDP-lagen

| Laag | Controlepunt | Typisch symptoom als het hier fout gaat |
|---|---|---|
| Netwerk / VPN / DNS | Juiste IP via DNS, VPN actief, route bereikbaar | Time-out, *Host niet gevonden* |
| Poort & Firewall | TCP 3389 (en optioneel UDP 3389), juist firewallprofiel | `TcpTestSucceeded: False` |
| RDP-host & Service | Windows Pro/Enterprise/Server, RDP aan, `TermService` draait | Poort 3389 luistert niet |
| Authenticatie | Gebruikersnaamformaat, wachtwoord, NLA, CredSSP-updates | *Authentication error*, *CredSSP*, *Requires NLA* |
| Autorisatie | Groep `Remote Desktop Users` + GPO *Allow log on through RDS* | *Account is niet gemachtigd* / *Logon type not granted* |
| Sessies & Licenties | Max. 2 beheersessies zonder RDS-rol; RDS-licentieserver | *Maximum aantal verbindingen bereikt* of licentiemelding |

## Diagnosepad

Werk de stappen van buiten (client) naar binnen (doelsysteem) af.

1. **Test DNS en TCP-poort 3389 vanaf de client**: draai `Resolve-DnsName` en `Test-NetConnection -ComputerName SRV-APP01.contoso.local -Port 3389`.
   - Lost de naam niet op of verwijst hij naar een oud IP? -> Controleer VPN en DNS (`dns-werkt-niet-diagnosepad`).
   - Is `TcpTestSucceeded` gelijk aan **`False`**? -> De blokkade zit in netwerk, firewall, uitgeschakelde RDP of een gestopte service. Ga naar stap 2 en 3.
   - Is `TcpTestSucceeded` gelijk aan **`True`**? -> Netwerk, poort en luisterende service werken! Sla stap 2 en 3 over en ga direct naar stap 4.
2. **Controleer RDP-inschakeling en `TermService` op het doelsysteem** (via console, hypervisor of PowerShell Remoting):
   - Controleer de Windows-editie: Windows 10/11 **Home** kan geen RDP-verbindingen ontvangen (alleen Pro, Enterprise, Education of Windows Server).
   - Controleer of registerwaarde `fDenyTSConnections` gelijk is aan `0` (0 = ingeschakeld, 1 = uitgeschakeld).
   - Controleer of de service `TermService` (*Remote Desktop Services*) draait en of het systeem luistert op poort 3389 (`Get-NetTCPConnection -LocalPort 3389 -State Listen`). Let op: soms is de luisterpoort via het register gewijzigd naar een niet-standaard poort!
3. **Controleer Windows Firewall, netwerkprofiel en tussengelegen firewalls**:
   - Controleer met `Get-NetConnectionProfile` op welk profiel de netwerkadapter staat (`DomainAuthenticated`, `Private` of `Public`). Als de adapter per ongeluk op `Public` staat, worden RDP-regels die alleen voor `Domain`/`Private` gelden geblokkeerd.
   - Controleer of de ingebouwde firewallregels `RemoteDesktop*` ingeschakeld zijn voor het actieve profiel.
   - Klopt alles lokaal op het doelsysteem maar blijft poort 3389 dicht? -> Controleer VPN-split-tunnel, VLAN-ACL's of de centrale firewall.
4. **Controleer aanmeldformaat, NLA en CredSSP**:
   - Controleer het gebruikersnaamformaat: `CONTOSO\j.jansen` of `j.jansen@contoso.nl` voor een domeinaccount, en `.\beheerder` of `COMPUTERNAAM\beheerder` voor een lokaal account.
   - **NLA-fout** (*The remote computer requires Network Level Authentication*): de client kan niet vooraf authenticeren (bijv. domeincontroller onbereikbaar via VPN, wachtwoord verlopen, of verouderde RDP-client). Test eerst of de client de domeincontroller bereikt of laat het wachtwoord eerst bijwerken.
   - **CredSSP-fout** (*CredSSP encryption oracle remediation*): verschil in patchniveau rond CVE-2018-0886 tussen client en server. Werk het verouderde systeem bij met Windows Updates; schakel de CredSSP-beveiliging niet blijvend uit.
5. **Controleer rechten (`Remote Desktop Users` en GPO)**:
   - Op het doelsysteem moet de gebruiker lid zijn van `Administrators` of `Remote Desktop Users` (let op: op een Domain Controller gelden strengere domeinrechten en bestaan lokale groepen niet).
   - Controleer via `gpresult /h` of een GPO het recht *Allow log on through Remote Desktop Services* overschrijft of het account in *Deny log on through Remote Desktop Services* plaatst.
6. **Controleer actieve/verbroken sessies en RDS-licenties**:
   - Een Windows Server zonder de rol Remote Desktop Session Host staat maximaal **2 gelijktijdige beheersessies** toe. Een Windows 10/11-werkplek staat slechts **1 actieve sessie** tegelijk toe.
   - Bekijk sessies met `qwinsta` (`query session`). Zitten er oude *Disconnected*-sessies in de weg? Meld deze uitsluitend na overleg af (niet-opgeslagen werk in die sessie gaat verloren!).
   - Bij een RDS-omgeving met fout over verlopen licenties of *grace period*: escaleer naar serverbeheer met de exacte melding (zie `rds-rollen-licenties-concept`).
7. **Controleer bij zwart scherm of bevriezende sessie**: als de sessie wel opent maar direct zwart blijft of vastloopt, controleer dan CPU/geheugen op de host, test met tijdelijk uitgeschakelde *Persistent bitmap caching* in `mstsc`, en controleer of **UDP 3389** onderweg hapert (pakketverlies over VPN/wifi op UDP 3389 geeft vaak vastlopende RDP-sessies).
8. **Lees RDP- en Security-logboeken op het doelsysteem**: bekijk `Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational`, `Microsoft-Windows-TerminalServices-LocalSessionManager/Operational` en het **Security**-logboek (Event ID 4625 voor mislukte aanmeldingen met exacte *Sub Status*).

> [!VERIFIEER] Bij verbinding maken met een uitsluitend **Microsoft Entra ID-joined** Windows 10/11-werkplek (zonder lokaal AD-domein) gelden specifieke eisen voor aanmeldformaat (`AzureAD\gebruiker@contoso.nl`), PKU2U en NLA/WebAuthn-instellingen. Controleer de actuele Microsoft-documentatie voor jouw Windows- en Entra-configuratie.

## Commando's

Vanaf de client DNS en TCP-poort 3389 testen (alleen lezen):

```powershell safe
Resolve-DnsName -Name SRV-APP01.contoso.local
Test-NetConnection -ComputerName SRV-APP01.contoso.local -Port 3389
```

Op het doelsysteem RDP-instelling, service, luisterende poort, netwerkprofiel, firewallregels en groepslidmaatschap controleren (alleen lezen, admin vereist):

```powershell safe admin
Get-Service -Name TermService
Get-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -Name fDenyTSConnections
Get-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name PortNumber, UserAuthentication
Get-NetTCPConnection -LocalPort 3389 -State Listen -ErrorAction SilentlyContinue
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory
Get-NetFirewallRule -Name 'RemoteDesktop*' | Select-Object Name, DisplayName, Enabled, Profile
Get-LocalGroupMember -Group 'Remote Desktop Users'
```

Actieve en verbroken sessies op een server opvragen en recente RDP-logboeken bekijken (alleen lezen, admin vereist voor volledige inzage):

```cmd safe
qwinsta /server:SRV-APP01.contoso.local
```

```powershell safe admin
Get-WinEvent -LogName 'Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational' -MaxEvents 15 |
  Select-Object TimeCreated, Id, Message | Format-List
```

Firewallregels voor RDP inschakelen en een gebruiker toevoegen aan `Remote Desktop Users` (wijzigt iets, admin vereist):

```powershell change admin
Enable-NetFirewallRule -Name 'RemoteDesktop-UserMode-In-TCP'
Add-LocalGroupMember -Group 'Remote Desktop Users' -Member 'CONTOSO\j.jansen'
```

## Parameters en registerwaarden

| Onderdeel | Betekenis |
|---|---|
| `fDenyTSConnections` | `0` = RDP is toegestaan; `1` = RDP is uitgeschakeld |
| `UserAuthentication` | `1` = Network Level Authentication (NLA) vereist; `0` = NLA uitgeschakeld |
| `PortNumber` | De TCP/UDP-poort waarop RDP luistert (standaard decimaal `3389`) |
| `-Name 'RemoteDesktop*'` | Taalonafhankelijke filter op ingebouwde RDP-firewallregels (werkt op zowel Engelse als Nederlandse Windows) |
| `qwinsta` | Verkorte naam voor `query session`; toont sessie-ID, gebruikersnaam en status (`Active` / `Disc`) |

## Voorbeeld

Een beheerder kan niet met RDP op `SRV-APP01.contoso.local` komen en krijgt een melding over het maximum aantal sessies. Vanaf een beheerwerkplek worden poort 3389 en de actieve sessies gecontroleerd (voorbeelduitvoer):

```text output
ComputerName     : SRV-APP01.contoso.local
RemoteAddress    : 10.10.20.15
RemotePort       : 3389
TcpTestSucceeded : True

 SESSIONNAME       USERNAME                 ID  STATE   TYPE        DEVICE
 services                                    0  Disc
 console                                     1  Conn
                   adm-bakker                2  Disc
                   adm-devries               3  Disc
```

Conclusie: netwerk en poort 3389 werken, maar twee eerdere beheerders hebben hun sessie met het kruisje gesloten in plaats van af te melden (`STATE: Disc`), waardoor beide beheersessies bezet zijn. Na overleg met een van beide collega's kan die sessie netjes worden afgemeld.

## Veelvoorkomende fouten

- **RDP rechtstreeks openzetten op het internet (port forwarding op TCP 3389)**: dit is een van de meest misbruikte aanvalsroutes voor brute-force en ransomware. Gebruik altijd een VPN, Remote Desktop Gateway of beveiligde bastion/zero-trust-toegang.
- **Filteren op Engelse firewall-DisplayGroup op Nederlandse Windows**: `Get-NetFirewallRule -DisplayGroup 'Remote Desktop'` geeft op een Nederlandse Windows een foutmelding omdat de weergavenaam *Extern bureaublad* is. Gebruik daarom `-Name 'RemoteDesktop*'`.
- **Sessie sluiten met het kruisje in plaats van afmelden**: het venster sluiten laat een sessie op `Disconnected` staan en houdt één van de twee beheersessies op een server bezet.
- **Vergeten dat de doel-pc in slaapstand staat**: een werkplek die in slaapstand (*Sleep*) is gegaan reageert niet op RDP. Controleer energiebeheer of gebruik Wake-on-LAN indien geconfigureerd.
- **NLA blijvend uitschakelen als snelle oplossing**: NLA beschermt tegen voor-authenticatie-aanvallen op de RDP-service. Zet NLA nooit blijvend uit in productie.

## Controle achteraf

- Test opnieuw met `mstsc.exe` onder het account van de gebruiker en controleer dat het bureaublad zonder waarschuwing of traagheid laadt.
- Controleer op het doelsysteem dat alleen noodzakelijke firewallprofielen (`Domain`/`Private`) openstaan en dat alleen bevoegde gebruikers in `Remote Desktop Users` staan.
- Instrueer de gebruiker of beheerder om na afloop via **Start -> Afmelden** uit te loggen zodat geen verbroken sessie blijft hangen.

## Waarschuwingen

> [!GEVAAR] Stel poort TCP 3389 nooit rechtstreeks bloot aan het publieke internet via NAT/port forwarding. Sta RDP alleen toe binnen beveiligde interne netwerken, via VPN of via een geharde RD Gateway.

> [!WAARSCHUWING] Meld een `Disconnected`-sessie van een collega met `logoff <id> /server:<host>` alleen af na overleg: alle open documenten en niet-opgeslagen wijzigingen in die sessie gaan direct verloren.

---
id: gebruikersprofiel-corrupt-tijdelijk-profiel
title: Corrupt gebruikersprofiel en tijdelijk profiel herstellen
category: servicedesk
subcategory: Aanmelden en domein
description: Stapsgewijze diagnose en veilig herstel wanneer Windows aanmeldt met een tijdelijk profiel (TEMP) of de fout "De User Profile Service verhindert het aanmelden" geeft.
kind: troubleshooting
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+
difficulty: gemiddeld
tech: [Windows, User Profile Service, Register, PowerShell, NTFS]
tags: [tijdelijk profiel, temporary profile, corrupt profiel, gebruikersprofiel, user profile service, profsvc, profilelist, .bak, ntuser.dat, event 1511, event 1515, event 1500, event 1508, bureaublad leeg, bestanden weg, sid, c:\users\temp, aanmelden, profiel herstellen]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [aanmelden-domeinverbinding-diagnosepad, windows-register-reg-commando, robocopy-bestanden-kopieren, schijf-vol-windows-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren]
rights: Lokaal Administrator-account (anders dan het getroffen gebruikersaccount) nodig voor registeraanpassingen, profielherstel en bestandsback-up
status: official
errorcodes: [Event 1511, Event 1515, Event 1500, Event 1508, User Profile Service failed]
source: Microsoft Learn - Windows Client troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/windows-client/ | unverified | niet live gecontroleerd (2026-12)
source: Microsoft Learn - reg export | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/reg-export | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - robocopy | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/robocopy | official | niet live gecontroleerd (2026-12)
---

## Doel

Een beschadigd Windows-gebruikersprofiel of een aanmelding met een **tijdelijk profiel** (`C:\Users\TEMP`) veilig herstellen zonder gebruikersbestanden te verliezen. De kern is rustig handelen: bestanden staan bijna altijd nog op schijf, maar onzorgvuldig verwijderen of opslaan in het tijdelijke profiel veroorzaakt wel dataverlies.

## Wanneer gebruik je dit?

- Een gebruiker meldt in paniek: *"Al mijn bureaubladiconen en documenten zijn weg!"* en Windows toont een melding *We kunnen u niet aanmelden bij uw account* (tijdelijk profiel).
- Bij het aanmelden verschijnt de fout *De service User Profile Service verhindert het aanmelden. Gebruikersprofiel kan niet worden geladen*.
- `echo %USERPROFILE%` toont `C:\Users\TEMP` (of `C:\Users\TEMP.CONTOSO`).
- In het **Application**-logboek staan fouten van `Microsoft-Windows-User Profiles Service` met Event ID `1500`, `1508`, `1511` of `1515`.

## Hoe een Windows-profiel werkt

Een lokaal Windows-profiel bestaat uit drie gekoppelde onderdelen:

| Onderdeel | Locatie | Functie |
|---|---|---|
| Profielmap | `C:\Users\<gebruikersnaam>` | Bevat Documenten, Bureaublad, AppData en instellingen |
| Registerhive | `C:\Users\<gebruikersnaam>\NTUSER.DAT` | Wordt bij aanmelden geladen als `HKEY_CURRENT_USER` (`HKCU`) |
| Profielkoppeling | `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\<SID>` | Koppelt de Security Identifier (SID) van het account aan de profielmap |

Wanneer Windows `NTUSER.DAT` niet kan laden (bijvoorbeeld door een vergrendeld bestand na een update, een volle `C:`-schijf, antivirusscan of beschadigde NTFS-rechten), maakt de **User Profile Service** (`ProfSvc`) een tijdelijke registersleutel naar `C:\Users\TEMP` en hernoemt de originele SID-sleutel met het achtervoegsel `.bak`.

## Diagnosepad en herstelstappen

> [!WAARSCHUWING] Instrueer de gebruiker **direct** om geen nieuwe bestanden op te slaan in het tijdelijke profiel (`C:\Users\TEMP`), want Windows wist een tijdelijk profiel automatisch bij afmelden. Stel de gebruiker gerust dat de originele map onder `C:\Users` doorgaans nog intact is.

1. **Bevestig het tijdelijke profiel en lees de logboeken**: controleer `%USERPROFILE%` (toont `TEMP`) en bekijk het **Application**-logboek op Event ID `1500`, `1508`, `1511` en `1515` om de oorzaak te zien (bijv. toegang geweigerd op `NTUSER.DAT`, schijf vol of ontbrekende map).
2. **Controleer randoorzaken en probeer eerst een volledige herstart**:
   - Controleer of de `C:`-schijf nog voldoende ruimte heeft (zie `schijf-vol-windows-diagnosepad`); een 100% volle schijf verhindert het laden van `NTUSER.DAT`.
   - Controleer of de service `ProfSvc` actief is.
   - Start de pc één keer volledig opnieuw op (*Opnieuw opstarten*, niet alleen *Afsluiten* met Snel opstarten). Als een vergrendelde `NTUSER.DAT` door een lopende update of antivirusscan de tijdelijke blokkade veroorzaakte, herstelt Windows het profiel soms al vanzelf.
   - Blijft het tijdelijke profiel terugkomen? -> Ga naar stap 3.
3. **Meld de getroffen gebruiker volledig af en meld aan als andere Administrator**: je kunt het profiel en de registerhive niet veilig herstellen zolang het getroffen account nog aangemeld is. Gebruik een ander (lokaal) beheeraccount.
4. **Stel gebruikersbestanden veilig voordat je iets wijzigt**: controleer of `C:\Users\<gebruikersnaam>` aanwezig is en de documenten bevat. Maak bij belangrijke lokale bestanden (die niet in OneDrive staan) eerst een kopie met `robocopy` naar een veilige back-upmap (nooit in `C:\Users\TEMP`).
5. **Inspecteer `ProfileList` in het register en maak altijd eerst een back-up**:
   - Maak een export van de hele `ProfileList`-sleutel met `reg export`.
   - Bekijk alle SID-sleutels onder `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList`.
   - **Scenario A (`.bak`-sleutel aanwezig)**: je ziet dezelfde SID twee keer — één zonder `.bak` (wijzend naar `C:\Users\TEMP`) en één mét `.bak` (wijzend naar `C:\Users\<gebruikersnaam>`). Ga naar stap 6.
   - **Scenario B (geen `.bak`, of `NTUSER.DAT` echt corrupt)**: herstel via `.bak` werkt niet of lost de fout niet op. Ga naar stap 7 voor een schoon nieuw profiel.
6. **Herstel Scenario A (`.bak`-herstel in het register)**:
   - Controleer dubbel dat de `.bak`-sleutel echt naar de juiste bestaande map `C:\Users\<gebruikersnaam>` wijst.
   - Verwijder de tijdelijke SID-sleutel **zonder** `.bak` (die naar `C:\Users\TEMP` wijst).
   - Verwijder `.bak` uit de naam van de originele SID-sleutel.
   - Zet binnen die herstelde SID-sleutel de DWORD-waarde `State` op `0` (en `RefCount` op `0` als deze waarde aanwezig is).
   - Herstart de computer en laat de gebruiker opnieuw aanmelden. Lukt dit zonder melding? -> Ga naar stap 8. Mislukt het opnieuw? -> `NTUSER.DAT` is echt beschadigd; ga naar stap 7.
7. **Herstel Scenario B (schoon nieuw profiel aanmaken)**:
   - Hernoem de map `C:\Users\<gebruikersnaam>` naar `C:\Users\<gebruikersnaam>.old` (lukt hernoemen niet door open bestanden, herstart dan eerst als Administrator).
   - Verwijder de bijbehorende SID-sleutel(s) van deze gebruiker onder `ProfileList` (nadat de `reg export`-back-up in stap 5 is gemaakt!).
   - Herstart de computer en laat de gebruiker opnieuw aanmelden: Windows maakt nu een volledig nieuw, gezond profiel `C:\Users\<gebruikersnaam>` en een verse `NTUSER.DAT` aan.
   - Kopieer daarna met `robocopy` of Verkenner uitsluitend **gebruikersdata** terug vanuit `.old` (`Desktop`, `Documents`, `Pictures`, `Downloads`, `Favorites`, eventuele browserbladwijzers). **Kopieer nooit `NTUSER.DAT` of de volledige map `AppData` terug**, want dan kopieer je de corruptie mee.
8. **Controleer cloudkoppelingen en applicaties**: laat de gebruiker controleren of OneDrive (*Known Folder Move*), Microsoft Outlook, browserprofiel en printers weer normaal werken. Ruim de map `.old` pas op na enkele dagen en in overleg met de gebruiker.

## Commando's

Tijdelijk profiel controleren (als getroffen gebruiker, alleen lezen):

```cmd safe
echo %USERPROFILE%
whoami /user
```

Als andere Administrator: `ProfSvc`, relevante Event IDs en `ProfileList` uitlezen (alleen lezen, admin vereist):

```powershell safe admin
Get-Service -Name ProfSvc

Get-WinEvent -FilterHashtable @{
  LogName      = 'Application'
  ProviderName = 'Microsoft-Windows-User Profiles Service'
  Id           = 1500, 1508, 1511, 1515
} -MaxEvents 10 -ErrorAction SilentlyContinue |
  Select-Object TimeCreated, Id, Message | Format-List

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\*' |
  Select-Object PSChildName, ProfileImagePath, State, RefCount |
  Format-Table -AutoSize
```

Verplichte registerback-up maken van `ProfileList` en gebruikersdocumenten veiligstellen (wijzigt schijf/back-upmap, admin vereist):

```cmd change admin
mkdir C:\Temp
reg export "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList" C:\Temp\ProfileList-backup.reg /y
robocopy "C:\Users\j.jansen\Documents" "C:\Backup\j.jansen\Documents" /E /COPY:DAT /R:1 /W:2 /LOG:C:\Temp\backup-profiel.log
```

Registerherstel voor Scenario A uitvoeren op de exact gecontroleerde SID (destructief voor de tijdelijke registersleutel, admin vereist; vervang de voorbeeld-SID door de echte SID uit `ProfileList`!):

```powershell danger admin
$base = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList'
$sid  = 'S-1-5-21-1000000001-2000000002-3000000003-1104'

# Controleer eerst dat $sid naar TEMP wijst en "$sid.bak" naar het echte profiel
Remove-Item -Path "$base\$sid" -Recurse -Confirm
Rename-Item -Path "$base\$sid.bak" -NewName $sid
Set-ItemProperty -Path "$base\$sid" -Name State -Value 0 -Type DWord
Set-ItemProperty -Path "$base\$sid" -Name RefCount -Value 0 -Type DWord
```

## Parameters en onderdelen

| Onderdeel | Betekenis |
|---|---|
| `whoami /user` | Toont de exacte SID (`S-1-5-21-...`) van de gebruiker zodat je de juiste sleutel in `ProfileList` kiest |
| `Event 1511` / `1515` | `1511` = Windows kan lokaal profiel niet vinden en laadt tijdelijk profiel; `1515` = Windows heeft het originele profiel als back-up (`.bak`) gemarkeerd |
| `Event 1500` / `1508` | `1500` = profiel kan niet worden geladen; `1508` = registerhive (`NTUSER.DAT`) kon niet worden geladen |
| `reg export` | Slaat een registersleutel op als `.reg`-bestand zodat je wijzigingen altijd kunt terugdraaien |
| `State` / `RefCount` | Registerwaarden in `ProfileList`; terugzetten op `0` haalt de markering als back-up-/tijdelijk profiel weg |
| `-Confirm` | Dwingt PowerShell om vooraf om bevestiging te vragen voordat de tijdelijke sleutel verwijderd wordt |

## Voorbeeld

Gebruiker `j.jansen` meldt op `WS-042` dat het bureaublad leeg is. Als lokaal beheerder laat `ProfileList` het volgende zien (voorbeelduitvoer):

```text output
PSChildName                                   ProfileImagePath   State RefCount
-----------                                   ----------------   ----- --------
S-1-5-18                                      %systemroot%\sys..     0
S-1-5-19                                      %systemroot%\Ser..     0
S-1-5-20                                      %systemroot%\Ser..     0
S-1-5-21-1000000001-2000000002-3000000003-1104 C:\Users\TEMP       128        0
S-1-5-21-1000000001-2000000002-3000000003-1104.bak C:\Users\j.jansen 32768    0
```

Conclusie: klassiek Scenario A (`.bak`-sleutel aanwezig). Na het maken van `ProfileList-backup.reg`, het verwijderen van de `TEMP`-sleutel, het hernoemen van de `.bak`-sleutel, het op `0` zetten van `State` en een herstart laadt het oorspronkelijke profiel van `j.jansen` weer normaal.

## Veelvoorkomende fouten

- **Een gebruikersmap handmatig verwijderen in `C:\Users` om ruimte te maken**: hierdoor blijft de SID in `ProfileList` staan terwijl de map weg is, wat juist een tijdelijk profiel veroorzaakt bij de volgende aanmelding. Verwijder oude profielen altijd via **Systeemeigenschappen -> Gebruikersprofielen**.
- **`NTUSER.DAT` of heel `AppData` terugkopiëren naar een nieuw profiel**: daarmee verplaats je de beschadigde registerhive of kapotte rechten direct mee naar het nieuwe profiel.
- **Proberen te herstellen terwijl de gebruiker nog ingelogd is**: de profielmap en registerhive zijn dan in gebruik, waardoor hernoemen faalt of wijzigingen bij afmelden weer overschreven worden.
- **Verkeerde SID verwijderen in `ProfileList`**: verwijder nooit de systeem-SID's (`S-1-5-18`, `S-1-5-19`, `S-1-5-20`) en vergelijk altijd eerst `ProfileImagePath` en `whoami /user`.
- **Vergeten NTFS-rechten te controleren na kopiëren vanuit `.old`**: als je als Administrator mappen terugzet, controleer dan dat de gebruiker zelf *Volledig beheer* / eigenaarschap heeft op de teruggezette mappen.

## Controle achteraf

- Laat de gebruiker opnieuw aanmelden en controleer in CMD dat `echo %USERPROFILE%` weer `C:\Users\<gebruikersnaam>` toont (en niet `TEMP`).
- Controleer in het **Application**-logboek dat er geen nieuwe Event ID `1500`, `1508`, `1511` of `1515` verschijnt.
- Controleer samen met de gebruiker dat documenten, bureaublad, OneDrive en Outlook weer beschikbaar zijn.
- Ruim eventuele tijdelijke `.old`- of back-upmappen pas op na schriftelijk akkoord van de gebruiker en volgens het bewaarbeleid.

## Waarschuwingen

> [!GEVAAR] Onjuiste wijzigingen in `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList` kunnen ervoor zorgen dat geen enkel account of systeemservice meer goed aanmeldt. Maak altijd vooraf een back-up met `reg export` en raak `S-1-5-18`, `S-1-5-19` en `S-1-5-20` nooit aan.

> [!TIP] Als tijdelijke profielen herhaaldelijk terugkomen op dezelfde pc, onderzoek dan de diepere oorzaak: schijffouten (`chkdsk` / SMART), een krappe `C:`-schijf of een te agressieve antivirusscan op `NTUSER.DAT`.

---
id: cmdb-assetbeheer-onboarding-offboarding
title: CMDB, assetbeheer en onboarding/offboarding bij de servicedesk
category: servicedesk
subcategory: Beheerprocessen en administratie
description: Praktische richtlijn en checklists voor CMDB en IT-assetbeheer (ITAM), inclusief uitgifte en inname van hardware, accountbeheer en licenties bij onboarding en offboarding van medewerkers.
kind: procedure
platform: Platformonafhankelijk (Windows, Microsoft 365, Active Directory, ITSM)
version: ITIL 4 / algemene servicedeskpraktijk (MBO-4)
difficulty: beginner
tech: [CMDB, ITAM, ITSM, Active Directory, Microsoft 365, PowerShell]
tags: [cmdb, assetbeheer, itam, configuration item, ci, onboarding, offboarding, indiensttreding, uitdiensttreding, nieuwe medewerker, vertrekkende medewerker, laptop uitgeven, hardware innemen, checklist, serienummer, assettag, levenscyclus, lifecycle, itil]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [itil-incident-probleem-wijziging, m365-licenties-toewijzen, licentiebeheer-software-inventaris, ad-gebruikers-groepen-powershell, intune-apparaatbeheer-concept, avg-gdpr-privacy-voor-it-beheer]
rights: Servicedeskmedewerker met schrijfrechten in het ITSM/CMDB-systeem; beheerrechten in Active Directory, Entra ID en Intune voor account- en apparaatacties
status: general
errorcodes: []
source: Microsoft Learn - Remove a former employee and secure data | https://learn.microsoft.com/en-us/microsoft-365/admin/add-users/remove-former-employee | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | official | niet live gecontroleerd (2026-12)
source: AXELOS - ITIL 4 naslagkader | https://www.axelos.com/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Zorgen dat de organisatie altijd exact weet **welke hardware, software en accounts er zijn, wie ze gebruikt en hoe ze met elkaar samenhangen**, en dat indiensttreding (**onboarding**) en uitdiensttreding (**offboarding**) veilig, volledig en herhaalbaar verlopen. Een actuele CMDB voorkomt verdwenen laptops, onnodige licentiekosten en datalekken door openstaande oud-medewerkeraccounts.

## Wanneer gebruik je dit?

- Er treedt een nieuwe medewerker of stagiair in dienst (onboarding) die een werkplek, accounts en rechten nodig heeft.
- Een medewerker gaat uit dienst, wisselt van functie of levert apparatuur in (offboarding / overplaatsing).
- Een laptop, telefoon, monitor of dockingstation wordt ontvangen, gerepareerd, uitgeleend, vervangen of afgevoerd.
- De servicedesk zoekt bij een incident of wijziging snel op welk apparaat, serienummer of garantiecontract bij een gebruiker hoort.

## Begrippen: ITAM, CMDB en CI

| Begrip | Betekenis | Focus in de praktijk |
|---|---|---|
| **ITAM** (IT Asset Management) | Beheer van de volledige financiële en contractuele levenscyclus van IT-middelen | Aankoop, kosten, garantie, afschrijving, voorraad en softwarelicenties |
| **CMDB** (Configuration Management Database) | Centrale database met configuratie-items en hun **onderlinge relaties** | Technische configuratie, gekoppelde gebruiker/afdeling, impact bij storingen of changes |
| **CI** (Configuration Item) | Elk afzonderlijk te beheren onderdeel in de CMDB | Bijvoorbeeld: laptop `WS-042`, monitor, smartphone, server `SRV-APP01`, M365-licentie of applicatie |

Het verschil zit vooral in de **relaties**: ITAM weet dat laptop `AST-0142` € 1.250 kostte en tot 2028 garantie heeft; de CMDB legt vast dat `WS-042` gekoppeld is aan gebruiker `j.jansen`, afdeling Verkoop, BitLocker-sleutel in Intune en een dockingstation op locatie Utrecht.

## Levenscyclus van een IT-asset en verplichte CMDB-velden

Elke werkplek doorloopt zes vaste statusstappen: **1. Inkoop/Ontvangst** -> **2. Registratie & Labelling** -> **3. Op voorraad** -> **4. In gebruik** -> **5. Inname / Heruitgifte of Reparatie** -> **6. Veilige datavernietiging & Afgevoerd**.

Minimaal vast te leggen velden per hardware-CI:

| CMDB-veld | Voorbeeldwaarde | Waarom belangrijk? |
|---|---|---|
| Asset-tag / CI-ID | `AST-00142` | Unieke fysieke sticker voor snelle identificatie bij uitgifte en inname |
| Serienummer | `CN-000142-X9` | Onveranderlijke fabrieksidentificatie voor garantie, diefstalmelding en Intune/Autopilot |
| Merk en model | `ContosoBook Pro 14 G4` | Nodig voor drivers, opladers en vervangingsonderdelen |
| Hostnaam & MAC-adres | `WS-042` / `00-15-5D-01-42-10` | Koppeling met DNS, DHCP, Intune en security-alerts |
| Status | `In gebruik` / `Op voorraad` / `In reparatie` / `Afgevoerd` | Voorkomt spookvoorraad en toont direct beschikbare hardware |
| Eigenaar / Gebruiker | `j.jansen` (afdeling Verkoop) | Aansprakelijkheid en snelle check bij offboarding |
| Aankoopdatum & garantie | `2026-01-15` / `3 jaar Next Business Day` | Beslissen tussen repareren onder garantie of vervangen |
| Gekoppelde accessoires | Oplader 65W, USB-C-dock, headset, toegangspas | Voorkomt dat dure accessoires bij uitdiensttreding niet terugkomen |

## Procedure: Onboarding (indiensttreding)

Werk altijd op basis van een formele HR- of manageraanvraag in het ticketsysteem (nooit op mondeling verzoek).

1. **Verifieer de aanvraag**: controleer volledige naam, startdatum, afdeling, manager, functierol (standaardrechtenpakket) en benodigde hardware/telefoon.
2. **Account en toegangen inrichten (*least privilege*)**:
   - Maak het gebruikersaccount aan in Active Directory en/of Microsoft Entra ID volgens de geldende naamgevingsconventie.
   - Ken groepslidmaatschappen en applicatierechten toe op basis van de **functierol** (kopieer niet blind alle uitzonderingsrechten van een willekeurige collega).
   - Wijs de juiste Microsoft 365-licentie toe en bereid **MFA** (meervoudige authenticatie) voor.
3. **Hardware voorbereiden en registreren in CMDB**:
   - Rol het apparaat uit via Intune/Autopilot of bedrijfsimage, controleer updates en verifieer dat **BitLocker**-schijfversleuteling actief is en de herstelsleutel veilig in Entra ID/AD staat opgeslagen.
   - Plak de fysieke asset-tag, leg serienummer, hostnaam en accessoires vast in de CMDB en koppel de CI's aan de nieuwe medewerker met status `Gereserveerd` -> `In gebruik`.
4. **Uitgifte en korte gebruikersinstructie**:
   - Laat de medewerker een **ontvangst- en bruikleenbevestiging** tekenen (digitaal of op papier, gekoppeld aan het ticket).
   - Begeleid de eerste aanmelding, wachtwoordkeuze, MFA-registratie, VPN en werking van OneDrive/Teams.
5. **Ticket afronden**: controleer dat alle checklistpunten zijn afgevinkt en de CMDB-status actueel is voordat je het onboardingticket sluit.

## Procedure: Offboarding (uitdiensttreding)

Offboarding is een kritiek beveiligingsproces. Werk op basis van de officiële einddatum en -tijd van HR (bij ontslag op staande voet kan directe blokkade vereist zijn).

1. **Toegang direct intrekken op het afgesproken tijdstip**:
   - Schakel het gebruikersaccount uit in AD/Entra ID (**verwijder het account nog niet direct** zodat auditlogs, SID-koppelingen en postvakherstel intact blijven).
   - Reset het wachtwoord naar een willekeurige lange reeks en **trek alle actieve sessies en verversingstokens in** (in Entra Admin Center via *Revoke sessions*), zodat openstaande browser-, Teams- en telefoonsessies direct stoppen.
   - Verwijder gekoppelde MFA-methoden en blokkeer VPN-, SSH- of externe applicatietoegang.
2. **E-mail en bestanden veiligstellen (conform bedrijfsbeleid en AVG)**:
   - Zet het postvak indien aangevraagd en goedgekeurd om naar een **gedeeld postvak** (*Shared Mailbox*), stel eventueel een afwezigheidsbericht in en verberg het account uit de adreslijst (GAL).
   - Geef de manager (alleen na schriftelijke goedkeuring volgens privacybeleid) tijdelijke toegang tot zakelijke OneDrive-bestanden voor overdracht.
   - Verwijder de betaalde Microsoft 365-licentie **pas nadat** het postvak veilig is omgezet (anders wordt de mailbox na de bewaarperiode verwijderd!).
3. **Hardware innemen en controleren tegen de CMDB**:
   - Open de CMDB-kaart van de medewerker en neem **alle** gekoppelde CI's in: laptop, oplader, telefoon, simkaart, toegangspas, hardwaretoken, monitor en dockingstation.
   - Controleer serienummers en fysieke staat (schade noteren) en leg de innamebevestiging vast in het ticket.
4. **Apparaat veilig wissen en CMDB bijwerken**:
   - Ontkoppel het apparaat van de gebruiker in de CMDB (`Op voorraad` of `In voorbereiding`), voer een volledige wipe/herinstallatie uit (via Intune Wipe of schone installatie met behoud van BitLocker-bescherming) voordat heruitgifte plaatsvindt.
   - Gaat hardware definitief weg? Laat datadragers gecertificeerd wissen of fysiek vernietigen, bewaar het **vernietigingscertificaat** en zet de CMDB-status op `Afgevoerd`.
5. **Account definitief opschonen na bewaartermijn**: verwijder het uitgeschakelde account pas na de vastgelegde retentieperiode (bijv. 30-90 dagen, conform intern beleid en AVG).

## Commando's

Hardware- en OS-gegevens van een Windows-werkplek uitlezen om foutloos in de CMDB op te nemen (alleen lezen):

```powershell safe
$cs   = Get-CimInstance -ClassName Win32_ComputerSystem
$bios = Get-CimInstance -ClassName Win32_BIOS
$os   = Get-CimInstance -ClassName Win32_OperatingSystem
$nics = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | Select-Object -ExpandProperty MacAddress

[PSCustomObject]@{
  Hostname     = $env:COMPUTERNAME
  Manufacturer = $cs.Manufacturer
  Model        = $cs.Model
  SerialNumber = $bios.SerialNumber
  MemoryGB     = [math]::Round($cs.TotalPhysicalMemory / 1GB, 0)
  OS           = $os.Caption
  OSBuild      = $os.BuildNumber
  ActiveMACs   = ($nics -join ', ')
} | Format-List
```

BitLocker-status controleren vóór uitgifte van een laptop (alleen lezen, admin vereist):

```powershell safe admin
Get-BitLockerVolume -MountPoint C: |
  Select-Object MountPoint, ProtectionStatus, EncryptionPercentage
```

Bij offboarding in Active Directory eerst accountstatus en groepen inventariseren voor het dossier (alleen lezen, RSAT ActiveDirectory-module vereist):

```powershell safe
Get-ADUser -Identity j.jansen -Properties Enabled, Department, Manager |
  Select-Object SamAccountName, Enabled, Department, Manager
Get-ADPrincipalGroupMembership -Identity j.jansen | Select-Object Name
```

Active Directory-account uitschakelen en reden met ticketnummer vastleggen (wijzigt iets, AD-beheerrechten vereist):

```powershell change admin
Disable-ADAccount -Identity j.jansen
Set-ADUser -Identity j.jansen -Description "Uit dienst per 01-12-2026 - Ticket INC-2026-0412"
```

## Parameters en onderdelen

| Commando / onderdeel | Betekenis |
|---|---|
| `Win32_BIOS` (`SerialNumber`) | Leest het hardwarematige serienummer rechtstreeks uit de UEFI/BIOS (voorkomt tikfouten) |
| `Win32_ComputerSystem` | Geeft fabrikant, model en totaal fysiek RAM-geheugen terug |
| `Get-BitLockerVolume` | Verifieert of de systeemschijf daadwerkelijk versleuteld (`ProtectionStatus: On`) is |
| `Disable-ADAccount` | Schakelt een AD-account uit zonder het object en de SID direct te vernietigen |
| `Get-ADPrincipalGroupMembership` | Legt vast van welke beveiligingsgroepen een gebruiker lid was voordat toegang wordt verwijderd |

## Voorbeeld

Bij het klaarzetten van een nieuwe werkplek `WS-042` voor registratie in de CMDB geeft het inventarisatiecommando de volgende uitvoer (voorbeelduitvoer):

```text output
Hostname     : WS-042
Manufacturer : Contoso Hardware Ltd.
Model        : ContosoBook Pro 14 G4
SerialNumber : CN-000142-X9
MemoryGB     : 16
OS           : Microsoft Windows 11 Pro
OSBuild      : 22631
ActiveMACs   : 00-15-5D-01-42-10
```

De servicedeskmedewerker neemt deze exacte waarden over in het CMDB-record `AST-00142`, koppelt de bijbehorende oplader en USB-C-dock, controleert dat `Get-BitLockerVolume` op `On` staat en koppelt het CI aan de medewerker na ondertekening van de uitgiftebon.

## Veelvoorkomende fouten

- **CMDB alleen bij inkoop invullen en daarna niet bijhouden**: een verouderde CMDB wordt snel niet meer vertrouwd. Maak het bijwerken van de CMDB een verplicht stapje in elk uitgifte-, ruil-, reparatie- en innameticket.
- **Een leenlaptop uitgeven zonder registratie**: tijdelijke uitleen "voor één dag" is de belangrijkste oorzaak van zoekgeraakte hardware. Registreer ook leenapparatuur altijd met einddatum.
- **Actieve cloud-sessies niet intrekken bij offboarding**: alleen een AD-account uitschakelen of wachtwoord wijzigen is bij Microsoft 365 niet direct voldoende; bestaande OAuth-tokens op mobiele apps kunnen nog blijven werken totdat je sessies expliciet intrekt.
- **M365-licentie weghalen vóór conversie naar gedeeld postvak**: zonder conversie wordt het postvak na de retentieperiode onherroepelijk gewist.
- **Rechten van een andere medewerker blind kopiëren ("maak maar gelijk aan Piet")**: hierdoor ontstaan *privilege creep* en AVG-risico's omdat een nieuwe medewerker toegang krijgt tot mappen of systemen die niet bij de functie horen.
- **Privé- of medewerkerdata inzien zonder goedkeuring**: de servicedesk bekijkt nooit op eigen initiatief e-mails of persoonlijke bestanden van een vertrokken medewerker; dit mag uitsluitend op gedocumenteerd, formeel verzoek volgens het bedrijfs- en privacybeleid.

## Controle achteraf

- **Na onboarding**: nieuw account kan aanmelden met MFA, werkplek is versleuteld (BitLocker actief), alle uitgegeven CI's staan op `In gebruik` onder de juiste eigenaar en de ontvangstbevestiging hangt aan het ticket.
- **Na offboarding**: account is uitgeschakeld, alle actieve cloud-sessies zijn ingetrokken, licentie is vrijgegeven (na databeveiliging), alle in de CMDB vermelde hardware is fysiek terugontvangen en status is bijgewerkt.
- **Periodiek**: voer per kwartaal of halfjaar een steekproef uit tussen CMDB, Intune/AD en de fysieke voorraadkast om afwijkingen vroegtijdig op te sporen.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder een uitdienstgetreden account niet op de eerste dag direct uit Active Directory of Entra ID. Uitschakelen, sessies intrekken en pas na de afgesproken bewaartermijn opschonen voorkomt dataverlies en behoudt het auditspoor.

> [!INFO] Noteer bij elke wijziging in de CMDB en in AD-accountbeschrijvingen het bijbehorende **ticket- of RFC-nummer**. Zo is bij een audit of security-onderzoek altijd aantoonbaar wie een apparaat of toegang heeft goedgekeurd en uitgegeven.
