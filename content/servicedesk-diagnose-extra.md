---
id: laptop-start-niet-diagnosepad
title: Laptop start niet op: stroom en hardware diagnosepad
category: servicedesk
subcategory: Hardware en opstarten
description: Genummerd diagnosepad voor een laptop die helemaal niet aangaat of meteen uitvalt, van voeding en accu tot de keuze om te escaleren naar hardwarebeheer.
kind: troubleshooting
platform: Windows 10/11 laptops
difficulty: beginner
tech: [Hardware, Windows]
tags: [laptop start niet, laptop gaat niet aan, geen levensteken, zwart, laptop dood, laptop won't turn on, no power, power button, oplader, lader, accu, battery, hard reset, voeding, aan/uit-knop, led brandt niet]
wp: [B1-K1-W1, B1-K1-W2]
related: [windows-opstartproblemen-bcdedit-winre, laptop-zwart-scherm-geen-beeld-diagnosepad, windows-powercfg-batterij-slaapstand, oplossing-documenteren-escaleren, intake-checklist-meldingen]
rights: Geen; wel fysieke toegang tot het apparaat. Geen hardware openen zonder hardwarebeheer
status: practice
source: Microsoft Support - Windows | https://support.microsoft.com/windows | unverified | Hoofdpagina; niet live gecontroleerd (2026-12). Stappen volgen algemene praktijk; fabrikantspecifieke volgorde (hard reset) kan afwijken
---
## Doel

Vaststellen of een laptop die niet opstart een stroomprobleem, een weergaveprobleem of een softwareprobleem heeft, zodat je de gebruiker kunt helpen of het apparaat gericht doorzet.

## Wanneer gebruik je dit?

- De gebruiker meldt: "mijn laptop doet helemaal niets" of "hij gaat meteen weer uit".
- Er brandt geen enkele led en er klinkt geen ventilator.
- Windows start niet, maar je weet nog niet of het hardware of software is.

## Diagnosepad

1. Zit de laptop aan de oplader en brandt de laderled of de laadindicator van de laptop? Ja -> stap 3. Nee -> stap 2.
2. Test een andere stopcontactaansluiting, een ander netsnoer en (indien beschikbaar) een identieke, bekende goede lader. Brandt er nu een led? Ja -> oorzaak: defecte lader of kabel; vervang die. Nee -> stap 3.
3. Houd de aan/uit-knop 5 tot 10 seconden ingedrukt, ontkoppel de lader en alle randapparatuur (dock, usb-sticks, extern scherm) en wacht 30 seconden. Sluit alleen de lader aan en druk kort op de aan/uit-knop. Start de laptop? Ja -> oorzaak: vastgelopen voedingsstatus of een defect randapparaat; sluit randapparatuur een voor een weer aan. Nee -> stap 4.
4. Hoor je ventilator, zie je leds of hoor je pieptonen, maar blijft het scherm zwart? Ja -> ga naar het artikel over zwart scherm. Nee -> stap 5.
5. Is de laptop erg warm of koud geweest, of is er vocht of een val geweest? Ja -> niet blijven proberen aan te zetten; noteer dit en escaleer. Nee -> stap 6.
6. Start de laptop wel, maar valt Windows halverwege uit of zie je een herstelscherm? Ja -> ga naar het artikel over opstartproblemen. Nee -> escaleren naar hardwarebeheer.

## Wat controleer je bij de gebruiker?

| Vraag | Waarom |
| --- | --- |
| Wanneer deed hij het voor het laatst? | Plotseling uitvallen wijst op voeding of hardware, na een update op software |
| Brandt er een led of is er geluid? | Onderscheidt voeding van beeld |
| Is er iets gemorst, gevallen of verplaatst? | Fysieke schade is een directe escalatie |
| Welke lader wordt gebruikt? | Een lader met te laag vermogen kan opstarten voorkomen |

## Verwachte uitkomst

Na een succesvolle hard reset start de laptop gewoon op en toont Windows het aanmeldscherm. De accu kan leeg zijn; laat de laptop eerst 15 tot 30 minuten laden.

## Veelvoorkomende fouten

- Alleen op de aan/uit-knop drukken zonder eerst de lader en randapparatuur te ontkoppelen.
- Een lader van een ander merk met te laag wattage gebruiken.
- Een laptop in slaapstand voor uit aanzien: toets of touchpad aanraken en 10 seconden wachten.

## Controle achteraf

- Laptop start twee keer achter elkaar zonder problemen.
- Windows toont geen herstelscherm en datum en tijd kloppen.
- Voor een accuprobleem: controleer later het batterijrapport (zie het artikel over energiebeheer).

## Wanneer escaleren?

- Er is zichtbare schade of vochtschade.
- Geen levensteken met een bekende goede lader na de hard reset.
- Pieptonen of foutcodes op het scherm: noteer het patroon exact en geef het door.

> [!WAARSCHUWING] Open de laptop niet en haal de accu alleen uit als de fabrikant dat voor dit model als gebruikersstap toestaat. Dat is hardwarebeheer.

> [!INFO] De exacte hard-resetcombinatie verschilt per fabrikant en model. Raadpleeg de handleiding van het model als stap 3 niet werkt.
---
id: laptop-zwart-scherm-geen-beeld-diagnosepad
title: Laptop zwart scherm of geen beeld: diagnosepad
category: servicedesk
subcategory: Hardware en opstarten
description: Diagnosepad voor een laptop of pc die wel stroom heeft maar geen beeld toont, met onderscheid tussen scherm, uitvoerpoort, grafische driver en Windows-opstartfout.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Hardware, Beeldscherm]
tags: [zwart scherm, geen beeld, black screen, no display, laptop scherm zwart, beeld weg, monitor geen signaal, no signal, helderheid, projecteren, Win+P, grafische driver, display driver]
wp: [B1-K1-W1, B1-K1-W2]
related: [laptop-start-niet-diagnosepad, windows-externe-monitor-dock-diagnose, windows-opstartproblemen-bcdedit-winre, bluetooth-usb-monitor-diagnosepad, taakbalk-startmenu-reageert-niet-diagnosepad]
rights: Geen voor de basisstappen; beheerder voor stuurprogramma's
status: practice
source: Microsoft Support - Windows | https://support.microsoft.com/windows | unverified | Hoofdpagina; niet live gecontroleerd (2026-12)
---
## Doel

Onderscheiden of het zwarte scherm komt door het beeldscherm of de verbinding, een verkeerde projectiemodus, een driverprobleem of een Windows-opstartprobleem.

## Wanneer gebruik je dit?

- Het apparaat lijkt aan te staan (ventilator, leds), maar er is geen beeld.
- Beeld verdwijnt na het aanmelden of na het aansluiten van een dock of beamer.
- Alleen een zwart scherm met muisaanwijzer na het aanmelden.

## Diagnosepad

1. Hoor je ventilator of zie je leds? Nee -> ga naar het artikel over een laptop die niet start. Ja -> stap 2.
2. Is een dock, extern scherm of beamer aangesloten? Ja -> koppel alles los en herstart. Is er nu beeld? Ja -> oorzaak: verkeerd uitvoerscherm of defecte kabel; zie het artikel over externe monitor of dock. Nee -> stap 3.
3. Druk op Windows-toets + P en kies met de pijltoetsen en Enter een andere projectiemodus (bijvoorbeeld alleen pc-scherm). Is er beeld? Ja -> oorzaak: verkeerde projectiemodus. Nee -> stap 4.
4. Verhoog de helderheid met de functietoets en houd de aan/uit-knop 10 seconden ingedrukt voor een geforceerde herstart. Beeld terug? Ja -> oorzaak: helderheid op nul of een vastgelopen toestand. Nee -> stap 5.
5. Zie je het logo van de fabrikant en daarna zwart? Ja -> vermoedelijk Windows of driver; start in Veilige modus via herstelomgeving (drie keer onderbroken opstart roept meestal de herstelomgeving op). Nee (zelfs geen logo) -> escaleren: mogelijk paneel- of moederbordprobleem.
6. Zwart scherm met muisaanwijzer na aanmelden? Druk Ctrl+Shift+Esc, kies **Nieuwe taak uitvoeren** en start `explorer.exe`. Verschijnt het bureaublad? Ja -> zie het artikel over taakbalk en startmenu. Nee -> escaleer.

## Commando's

Bij een zwart scherm met muis: in Taakbeheer, Nieuwe taak uitvoeren, dit starten.

```cmd change
explorer.exe
```

## Wat controleer je bij de gebruiker?

- Is het scherm van de laptop zelf zwart of ook een extern scherm?
- Gebeurde het na een update, een nieuwe dock of het sluiten van het deksel?
- Verschijnt het logo van de fabrikant?

## Controle achteraf

- Beeld blijft aanwezig na een herstart.
- Het aangesloten scherm toont het juiste scherm en de juiste resolutie.
- Bij driveringreep: noteer de versie en het tijdstip in het ticket.

## Wanneer escaleren?

- Geen logo, ook niet na hard reset en zonder randapparatuur.
- Beeld verdwijnt telkens na een bepaald tijdstip of temperatuur.
- Herstelomgeving wordt niet bereikt.

> [!TIP] Een externe monitor aansluiten op een laptop met zwart intern scherm geeft snel uitsluitsel: is daarop beeld, dan is het interne paneel of de kabel het probleem, niet Windows.

> [!INFO] Of drie onderbroken opstarten de herstelomgeving oproepen is gedrag van Windows 10/11; bevestig dit per model als het niet werkt.
---
id: taakbalk-startmenu-reageert-niet-diagnosepad
title: Taakbalk of Startmenu reageert niet: diagnosepad
category: servicedesk
subcategory: Windows-gebruikersomgeving
description: Diagnosepad voor een Windows-client waar de taakbalk, het Startmenu of Verkenner bevriest of niet opent, met herstart van explorer.exe als eerste stap.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, PowerShell]
tags: [taakbalk werkt niet, startmenu werkt niet, taskbar not responding, start menu not opening, explorer.exe, Verkenner crasht, bureaublad leeg, Windows Shell Experience Host, StartMenuExperienceHost, kritieke fout startmenu, icoontjes weg]
wp: [B1-K1-W1, B1-K1-W2]
related: [wsrv-troubleshoot-sfc-dism-component-store, gebruikersprofiel-corrupt-tijdelijk-profiel, windows-clean-boot-diagnose, event-viewer-get-winevent-wevtutil, trage-pc-diagnosepad]
rights: Gebruiker kan zijn eigen explorer.exe herstarten; sfc en DISM vragen een beheerder
status: practice
errorcodes: []
source: Microsoft Learn - taskkill | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/taskkill | unverified | Niet live gecontroleerd (2026-12)
---
## Doel

De Windows-schil (explorer.exe: taakbalk, Startmenu, bureaublad) herstellen zonder de pc te herstarten, en bepalen of het een tijdelijk vastlopen, een beschadigd profiel of beschadigde systeembestanden is.

## Wanneer gebruik je dit?

- Klikken op Start of de taakbalk doet niets of de taakbalk is wit/leeg.
- Verkenner sluit zichzelf of de muis werkt wel maar het bureaublad ververst niet.
- Na een update of aanmelden blijft de schil hangen.

## Diagnosepad

1. Werkt Ctrl+Shift+Esc (Taakbeheer)? Ja -> stap 2. Nee -> geforceerd herstarten (aan/uit-knop lang indrukken) en daarna stap 2 als het blijft optreden.
2. Zoek in Taakbeheer het proces Windows Verkenner, kies **Opnieuw starten**. Komt de taakbalk terug? Ja -> oorzaak: vastgelopen schil. Doorgaan met stap 5 voor de oorzaak. Nee -> stap 3.
3. Kies **Nieuwe taak uitvoeren** en start `explorer.exe`. Verschijnt het bureaublad? Ja -> stap 5. Nee -> stap 4.
4. Een beheerder voert `sfc /scannow` uit (zie het artikel over sfc en DISM). Opgelost? Ja -> oorzaak: beschadigd systeembestand. Nee -> test met een ander gebruikersaccount: werkt dat wel -> beschadigd profiel (zie profielartikel), anders escaleren.
5. Komt het vaker voor? Controleer of een recente update, shell-uitbreiding of schermsoftware samenvalt (schone start). Eenmalig -> sluit af met controle.

## Commando's

Schil herstarten vanaf een opdrachtprompt van de gebruiker (alleen deze sessie):

```cmd change
taskkill /f /im explorer.exe
start explorer.exe
```

Foutenlog van de afgelopen uren bekijken, alleen lezen:

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Application'; Level=2; StartTime=(Get-Date).AddHours(-4)} -MaxEvents 20 | Select-Object TimeCreated, ProviderName, Id, Message
```

## Voorbeeld

Na de maandelijkse update toont een laptop een grijze taakbalk. Opnieuw starten van Windows Verkenner herstelt de balk. Er staan twee fouten van `Application Error` voor `explorer.exe` rond het aanmeldtijdstip; de gebruiker krijgt het advies de pc volledig opnieuw op te starten en bij herhaling te melden.

## Veelvoorkomende fouten

- `taskkill /f` uitvoeren terwijl de gebruiker nog ongeopende bestanden in Verkenner heeft: eerst vragen om werk op te slaan.
- Direct een herinstallatie of profielverwijdering voorstellen terwijl herstart van explorer.exe volstaat.

## Controle achteraf

- Taakbalk, Startmenu en bureaublad reageren na een herstart.
- Zoeken in het Startmenu geeft resultaat.
- Geen nieuwe `explorer.exe`-fouten in het Application-logboek na de actie.

## Wanneer escaleren?

- Probleem keert elke aanmelding terug en ook in een nieuw profiel.
- sfc meldt beschadigingen die niet te herstellen zijn.

> [!WAARSCHUWING] `taskkill /f` beëindigt de schil hard. Open mappen sluiten en niet-opgeslagen bestanden in Verkenner-gerelateerde apps kunnen verloren gaan.
---
id: toetsenbord-taal-indeling-verkeerd-diagnosepad
title: Toetsenbord typt verkeerde tekens: taal en indeling controleren
category: servicedesk
subcategory: Windows-gebruikersomgeving
description: Diagnosepad voor een toetsenbord dat verkeerde tekens geeft, zoals @ en " verwisseld of een Amerikaanse indeling, met controle van invoertaal, indeling en sneltoetsen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [toetsenbord typt verkeerd, verkeerde tekens, apenstaartje werkt niet, @ en " verwisseld, qwerty azerty, toetsenbordindeling, invoertaal, keyboard layout, language bar, Win+spatie, Alt+Shift, US International, Get-WinUserLanguageList]
wp: [B1-K1-W1, B1-K1-W2]
related: [bluetooth-usb-monitor-diagnosepad, windows-clean-boot-diagnose, gpupdate-gpresult]
rights: Gebruiker kan eigen invoertalen aanpassen; beleid kan dit beperken
status: practice
source: Microsoft Learn - Get-WinUserLanguageList | https://learn.microsoft.com/en-us/powershell/module/international/get-winuserlanguagelist | unverified | Niet live gecontroleerd (2026-12)
---
## Doel

Snel bepalen of een toetsenbord verkeerde tekens geeft door de Windows-invoerindeling (meestal een onbedoeld gewisselde taal) of door fysieke hardware.

## Wanneer gebruik je dit?

- De gebruiker typt `@` en krijgt `"`, of de `\` en `/` zitten op andere toetsen.
- Het toetsenbord is net aangesloten, of de gebruiker drukte per ongeluk op een sneltoets.
- Wachtwoorden worden geweigerd terwijl de gebruiker zeker is van het wachtwoord.

## Diagnosepad

1. Welke taal staat rechtsonder op de taakbalk (bijvoorbeeld NLD of ENG)? Staat daar een andere taal dan verwacht? Ja -> druk Windows-toets + spatie en kies de juiste invoer. Is het opgelost? Ja -> oorzaak: per ongeluk gewisseld door sneltoets (Windows+spatie of Alt+Shift). Nee -> stap 2.
2. Staat de juiste taal, maar nog verkeerde tekens? Open Kladblok en typ de tekens. Typen ze daar ook verkeerd? Ja -> stap 3. Nee -> probleem in de app of de externe sessie (RDP/virtuele machine heeft eigen indeling).
3. Controleer de indeling bij de taal (bijvoorbeeld Nederlands tegenover Verenigde Staten - internationaal). Verkeerde indeling? Ja -> verwijder die of zet de juiste bovenaan. Nee -> stap 4.
4. Zijn het fysiek andere tekens op de keycaps dan op het scherm? Fysiek toetsenbord van een ander land (US-toetsenbord) -> kies de indeling die bij het toetsenbord past. Zelfde toetsenbord werkt op een andere pc goed? Ja -> Windows-instelling. Nee -> hardware of verbinding (zie het artikel over Bluetooth en USB).
5. Wijzigt de indeling bij elke aanmelding terug? Controleer het beleid en of er meerdere profielen of een virtuele sessie meespelen; escaleer als dit structureel is.

## Commando's

Ingestelde talen en indelingen van de gebruiker bekijken (alleen lezen):

```powershell safe
Get-WinUserLanguageList | Select-Object LanguageTag, LanguageName, InputMethodTips
```

Voorbeelduitvoer (afgekort, verschilt per pc):

```text output
LanguageTag LanguageName          InputMethodTips
----------- ------------          ---------------
nl-NL       Nederlands            {0413:00020409}
en-US       Engels (VS)           {0409:00000409}
```

## Veelvoorkomende fouten

- Aannemen dat een wachtwoord fout is, terwijl de invoerindeling verkeerd stond; laat de gebruiker het wachtwoord zichtbaar typen met het oogje in het veld.
- In een RDP- of VM-sessie de indeling van de lokale pc corrigeren in plaats van die in de sessie.

## Controle achteraf

- De gebruiker typt `@`, `"`, `\` en `/` en ziet de juiste tekens.
- De indeling blijft na afmelden en opnieuw aanmelden behouden.

## Wanneer escaleren?

- Indeling reset bij elke aanmelding (beleid of profielprobleem).
- Toetsenbord geeft ook op een andere pc verkeerde tekens: defect toetsenbord, vervangen.

> [!TIP] Laat de gebruiker de tekens eerst in Kladblok testen. Dan staat vast of het Windows of de toepassing is.

> [!INFO] De codes in de voorbeelduitvoer zijn voorbeeldwaarden; de werkelijke indelingscodes verschillen per taal en indeling.
---
id: netwerkschijf-ontbreekt-na-aanmelden-diagnosepad
title: Netwerkschijf ontbreekt of heeft een rood kruis: diagnosepad
category: servicedesk
subcategory: Bestanden en shares
description: Diagnosepad voor een gekoppelde netwerkschijf die na het aanmelden ontbreekt of een rood kruis toont, met controle van verbinding, naamresolutie, inloggegevens en groepsbeleid.
kind: troubleshooting
platform: Windows 10/11 in een domein
difficulty: gemiddeld
tech: [Windows, CMD, PowerShell, SMB, GPO]
tags: [netwerkschijf ontbreekt, mapped drive, rood kruis, network drive disconnected, schijfletter weg, H-schijf, share niet gekoppeld, net use, Get-SmbMapping, groepsbeleid drive maps, niet verbonden, VPN]
wp: [B1-K1-W1, B1-K1-W2]
related: [net-use-systeemfouten-5-53-67-1219-1326, netwerkshares-net-use-smbshare, gpupdate-gpresult, vpn-problemen-diagnosepad, toegang-geweigerd-rechten-diagnosepad, dns-werkt-niet-diagnosepad]
rights: Gebruiker kan zijn eigen koppelingen bekijken; beheerder voor beleid
status: practice
source: Microsoft Learn - net use | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/net-use | unverified | Niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get-SmbMapping | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbmapping | unverified | Niet live gecontroleerd (2026-12)
---
## Doel

Uitzoeken waarom een netwerkschijf (bijvoorbeeld `H:` of `S:`) na aanmelden niet verschijnt of als niet verbonden is gemarkeerd, en de koppeling herstellen.

## Wanneer gebruik je dit?

- Een schijfletter in Verkenner heeft een rood kruis of ontbreekt na een herstart of na thuiswerken.
- Een gebruiker heeft de schijf gisteren nog gehad.
- Toegang werkt via het pad `\\server\share` maar niet via de letter.

## Diagnosepad

1. Is de gebruiker op het kantoornetwerk of via VPN verbonden? Nee -> verbind eerst het netwerk of de VPN en controleer daarna de schijf. Ja -> stap 2.
2. Open het UNC-pad `\\server\share` handmatig. Opent het? Ja -> stap 4. Nee -> stap 3.
3. Foutmelding? "Netwerkpad niet gevonden" -> naamresolutie of server uit (zie het DNS- of netwerkpad); "Toegang geweigerd" -> rechten of verkeerde account (zie het rechtenpad); wachtwoord gevraagd -> opgeslagen referenties verlopen.
4. De schijf opent via UNC, maar niet via de letter? Voer `net use` uit en kijk of de letter de status Niet beschikbaar heeft. Ja -> verwijder de koppeling en koppel opnieuw (zie commando's). Nee -> stap 5.
5. Is de koppeling eigenlijk afkomstig van groepsbeleid (drive maps) of een aanmeldscript? Ja -> voer `gpupdate /force` uit en meld opnieuw aan; controleer met `gpresult`. Nee -> koppel handmatig opnieuw.
6. Komt het alleen voor na slaapstand of ontkoppelen van VPN? Ja -> oorzaak: koppeling verloopt als de verbinding wegvalt; opnieuw aanmelden of koppeling verversen.

## Commando's

Bestaande koppelingen en status bekijken (alleen lezen):

```cmd safe
net use
```

```powershell safe
Get-SmbMapping | Select-Object LocalPath, RemotePath, Status
```

Een kapotte koppeling verwijderen en opnieuw maken. `H:` en het pad zijn voorbeeldwaarden:

```cmd change
net use H: /delete
net use H: \\fs01.contoso.local\home\jdoe /persistent:yes
```

## Voorbeeld

Gebruiker `jdoe` ziet `H:` met een rood kruis na thuiswerken. `net use` toont status `Niet beschikbaar`. Na het verbinden van de VPN en `net use H: /delete` plus opnieuw koppelen werkt de schijf. De gebruiker krijgt de tip eerst de VPN te starten en dan pas bestanden te openen.

## Veelvoorkomende fouten

- Een schijf met `/persistent:yes` aanmaken die door beleid wordt beheerd: de koppeling wordt bij de volgende aanmelding door het beleid overschreven of botst ermee.
- Alleen de letter verwijderen terwijl het pad zelf niet bereikbaar is.

## Controle achteraf

- `net use` toont de schijf met status OK.
- De gebruiker kan een testbestand openen en opslaan.
- Na afmelden en aanmelden is de schijf er nog.

## Wanneer escaleren?

- UNC-pad is voor niemand bereikbaar (serverprobleem).
- Beleid koppelt de schijf niet, ook niet na `gpupdate /force` en nieuwe aanmelding.

> [!WAARSCHUWING] Verwijder met `net use * /delete` nooit alle koppelingen van een gebruiker zonder overleg; sommige zijn bewust beheerd of nodig voor een app.

> [!INFO] Het pad `\\fs01.contoso.local\home\jdoe` is een voorbeeld; gebruik het echte pad uit de beheerdocumentatie.
---
id: trage-netwerkschijf-diagnosepad
title: Trage netwerkschijf of share: diagnosepad
category: servicedesk
subcategory: Bestanden en shares
description: Diagnosepad voor trage toegang tot een bestandsshare, met onderscheid tussen netwerk, VPN, serverbelasting en bestandenlijst met veel kleine bestanden.
kind: troubleshooting
platform: Windows 10/11 met SMB-shares
difficulty: gemiddeld
tech: [Windows, PowerShell, SMB, Netwerk]
tags: [trage netwerkschijf, share traag, bestanden openen duurt lang, slow file share, slow network drive, SMB, Get-SmbConnection, Test-NetConnection, poort 445, VPN snelheid, veel kleine bestanden, antivirus, offline bestanden]
wp: [B1-K1-W1, B1-K1-W2]
related: [netwerkschijf-ontbreekt-na-aanmelden-diagnosepad, netwerkshares-net-use-smbshare, vpn-problemen-diagnosepad, trage-pc-diagnosepad, geen-internet-diagnosepad]
rights: Alleen lezen als gebruiker; serverkant door beheerder
status: practice
source: Microsoft Learn - Get-SmbConnection | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbconnection | unverified | Niet live gecontroleerd (2026-12)
source: Microsoft Learn - Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | unverified | Niet live gecontroleerd (2026-12)
---
## Doel

Bepalen waar de vertraging zit: bij de client, in het netwerk of de VPN, of op de fileserver, en daarmee bepalen wie het probleem moet oplossen.

## Wanneer gebruik je dit?

- Openen of opslaan van een bestand op de share duurt merkbaar langer dan normaal.
- Verkenner blijft "Bezig" tonen bij het openen van een map.
- Alleen thuis (VPN) of alleen op een bepaald kantoor is het traag.

## Diagnosepad

1. Is het traag voor alle gebruikers of voor een? Allemaal -> escaleer naar server- of netwerkbeheer met het tijdstip. Een -> stap 2.
2. Is de gebruiker via VPN of Wi-Fi verbonden? Ja -> test met een kabel of op kantoor; verbetert het? Ja -> oorzaak: netwerkkwaliteit (zie het VPN- of Wi-Fi-pad). Nee -> stap 3.
3. Test de verbinding met de server (zie commando's). Is de latentie hoog of valt er verkeer weg? Ja -> netwerkprobleem, escaleer. Nee -> stap 4.
4. Is een bepaalde map traag (duizenden kleine bestanden) of alles? Een map -> oorzaak: veel bestanden, geen netwerkfout; adviseer opschonen of archiveren. Alles -> stap 5.
5. Controleer met `Get-SmbConnection` welke SMB-versie wordt gebruikt en tot welke server de verbinding gaat. Verkeerde of oude server/pad (bijvoorbeeld een IP-adres van een oude server)? Ja -> pas het pad aan. Nee -> stap 6.
6. Is het pas traag na een wijziging (nieuw antivirus, update)? Noteer het en escaleer naar het beheerteam; testen zonder antivirus vraagt een beheerder.

## Commando's

Bereikbaarheid van de SMB-poort en responstijd testen. `fs01.contoso.local` is een voorbeeld:

```powershell safe
Test-NetConnection -ComputerName fs01.contoso.local -Port 445
```

Actieve SMB-verbindingen met serversnelheid en versie bekijken:

```powershell safe
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, UserName
```

## Veelvoorkomende fouten

- Een trage map melden als "de hele share is traag"; vraag eerst of andere mappen wel snel zijn.
- Een kopieersnelheid meten met een heel klein bestand; gebruik een bestand van enkele honderden MB voor een eerlijke test.

## Controle achteraf

- Dezelfde actie (map openen, bestand van een afgesproken grootte kopiëren) duurt binnen de afgesproken tijd.
- De gebruiker bevestigt na twee werkdagen dat het probleem weg is.

## Wanneer escaleren?

- Meerdere gebruikers of locaties zijn getroffen.
- `Test-NetConnection` toont geen verbinding op poort 445.
- Het probleem begon na een wijziging aan server, netwerk of beveiligingssoftware.

> [!INFO] Hoe snel een share hoort te zijn hangt van netwerk en server af. Vraag het beheerteam om een referentiewaarde voordat je een snelheid afkeurt.

> [!VERIFIEER] Welke velden `Get-SmbConnection` toont en hoe latentie precies wordt weergegeven kan per Windows-versie verschillen; controleer op een testclient.
