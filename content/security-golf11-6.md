---
id: office-macros-centraal-beperken
title: Office-macro's centraal beperken met beleid en vertrouwde locaties
category: security
subcategory: endpointbeveiliging
description: Macro's uit internetbestanden blokkeren, alleen ondertekende macro's toestaan en vertrouwde locaties beheersbaar houden via groepsbeleid.
kind: procedure
platform: Windows 10 en 11 met Microsoft 365 Apps
difficulty: gemiddeld
tech: [Microsoft 365 Apps, Groepsbeleid, Office, VBA]
tags: [office, macro, vba, groepsbeleid, vertrouwde locaties, malware, phishing, beleid]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Macro's in Word- en Excel-bestanden blijven een veelgebruikte route voor malware. Met beleid op alle werkstations bepaal je centraal welke macro's mogen draaien, zonder dat elke gebruiker de beveiligingsinstellingen zelf hoeft aan te passen.

## Drie lagen

Combineer deze lagen:

| Laag | Doel | Aanbevolen instelling |
|---|---|---|
| Macro's uit internetbestanden | Voorkomt uitvoering van macro's in gedownloade en gemailde bestanden | Ingeschakeld |
| Meldingen voor VBA-macro's | Bepaalt wat er gebeurt bij ongetekende macro's | Alleen ondertekende macro's toestaan |
| Vertrouwde locaties | Bestanden op deze plekken mogen macro's draaien zonder melding | Alleen beheerde mappen waarin gebruikers niet kunnen schrijven |

Pas deze instellingen toe via groepsbeleid (Group Policy) of via een cloudbeleid zoals Microsoft Intune. Wijzig de registerwaarden niet met de hand op losse computers, want die zijn dan niet centraal beheerd en kunnen door beleid worden overschreven.

## Stappen

1. Importeer de Office-beheersjablonen (ADMX) en bewerk in de console Groepsbeleidsbeheer een beleidsobject dat is gekoppeld aan de OE van de gebruikers. Ga naar Gebruikersconfiguratie, Beheersjablonen en zoek per app (Word, Excel, PowerPoint) onder de beveiligingsopties naar het Vertrouwenscentrum.
2. Zet de instelling voor het blokkeren van macro's uit internetbestanden op Ingeschakeld voor elke Office-app die je gebruikt.
3. Stel de VBA-meldingen zo in dat alleen ondertekende macro's worden toegestaan.
4. Voeg bij de vertrouwde locaties alleen beheerde mappen toe. Netwerklocaties werken pas als je ze in het beleid uitdrukkelijk toestaat.
5. Ververs het beleid op een testcomputer, aangemeld als testgebruiker:

```powershell
gpupdate /force
```

## Controle op het werkstation

Controleer als de aangemelde gebruiker of de blokkering voor Word is ingesteld. De waarde hoort 1 te zijn; een foutmelding betekent dat de instelling ontbreekt:

```powershell
Get-ItemProperty -Path "HKCU:\Software\Policies\Microsoft\Office\16.0\Word\Security" -Name blockcontentexecutionfrominternet
```

Met `gpresult /r /scope user` zie je welke beleidsobjecten op de gebruiker zijn toegepast.

## Vertrouwde locaties goed inrichten

Een vertrouwde locatie is een uitzondering op de beveiliging. Maak nooit een vertrouwde locatie aan voor de Downloads-map, een gebruikersprofiel of een share waar iedereen naartoe kan schrijven. Een aanvaller die daar een bestand plaatst, kan zijn macro's zonder melding laten uitvoeren.

Is een macrobestand echt nodig, beoordeel dan eerst de code en laat het ondertekenen met een intern certificaat. Verspreid dat certificaat naar de vertrouwde uitgevers van de gebruikers. Noteer elke uitzondering met een eigenaar en een einddatum.

## Veelgemaakte fouten

- Alleen Word instellen, terwijl Excel en PowerPoint macro's ook kunnen uitvoeren.
- Een vertrouwde locatie aanmaken voor een schrijfbare netwerkshare.
- Gebruikers leren op "Inhoud inschakelen" te klikken bij elke onverwachte mail. Een bijlage die om macro's vraagt, is een reden om de servicedesk te bellen.

## Controle achteraf

- Open een Office-bestand met een macro dat van internet is gedownload. De app mag de macro niet uitvoeren.
- Controleer met de PowerShell-opdracht dat de waarde is ingesteld.
- Controleer met `gpresult /r /scope user` dat het beleid op de gebruiker is toegepast.

---
id: lokale-beheerrechten-eindgebruikers-wegnemen
title: Lokale beheerrechten van eindgebruikers wegnemen en uitzonderingen regelen
category: security
subcategory: endpointbeveiliging
description: Waarom gebruikers geen lokale beheerder horen te zijn, hoe je de huidige situatie inventariseert en hoe je softwarebehoeften zonder die rechten oplost.
kind: procedure
platform: Windows 10 en 11
difficulty: gemiddeld
tech: [Windows, PowerShell, Active Directory, Intune, UAC]
tags: [lokale admin, beheerrechten, least privilege, uac, softwarebeheer, endpoint, beheer]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker die lokaal beheerder is op zijn laptop kan software installeren, beveiligingsinstellingen uitschakelen en malware met verhoogde rechten laten draaien. In een zakelijke omgeving horen eindgebruikers daarom standaardaccounts te hebben. Het lastige is niet het verwijderen van de rechten, maar het oplossen van de behoefte die erachter zit.

## Waarom lokale beheerrechten risicovol zijn

Lokale beheerrechten geven toegang tot systeeminstellingen, services en de profielen van andere gebruikers op hetzelfde toestel. Malware die onder zo'n account draait, kan zich makkelijk vastzetten en beveiligingsagents uitschakelen. Een standaardgebruiker heeft voor systeemwijzigingen de gegevens van een beheerder nodig. Dat beperkt de schade.

## Inventariseren

Controleer eerst in een PowerShell-venster met beheerrechten wie er nu lokaal beheerder is. Gebruik de SID van de groep Administrators (S-1-5-32-544), omdat de groepsnaam per Windows-taal kan verschillen:

```powershell
Get-LocalGroupMember -SID S-1-5-32-544
```

Noteer per account of het een beheeraccount van de organisatie is, een persoonlijk account of een onbekend account. Onbekende accounts pak je als eerste aan.

## Stappen

1. Maak een apart beheeraccount aan voor de servicedesk en controleer dat je ermee kunt inloggen en beheertaken kunt uitvoeren. Doe dit vóór je een gebruiker verwijdert.
2. Verwijder het persoonlijke account uit de lokale beheerdersgroep. Gebruik voor een domeinaccount de vorm `<domein>\<gebruikersnaam>`:

```powershell
Remove-LocalGroupMember -SID S-1-5-32-544 -Member "<gebruikersnaam>"
```

3. Laat de gebruiker af- en opnieuw aanmelden en test met dat account. Een programma dat beheerrechten vraagt, moet een UAC-melding geven waarin om een beheerdersaccount wordt gevraagd.

Krijgt een gebruiker de rechten via een domeingroep, Groepsbeleid of Intune, pas het dan daar aan. Anders blijven de rechten bestaan of komen ze terug.

Let op: verwijder nooit het laatste lokale beheerdersaccount van een computer. Zonder werkend beheeraccount kun je het toestel alleen met een herstelprocedure weer beheren, wat veel tijd kost.

## Uitzonderingen oplossen

Voor de meeste softwarebehoeften bestaat een beheerde oplossing:

- Installaties die beheerrechten vragen: rol het pakket uit via het beheersysteem, zodat de installatie centraal draait.
- Ontwikkelaars die voor hun werk beheerrechten nodig hebben: laat ze werken in een virtuele machine of een aparte ontwikkelomgeving.
- Eenmalige beheerrechten: gebruik een systeem voor tijdelijke verhoging van rechten, met logging en een einddatum.

Leg elke uitzondering vast met een eigenaar, een reden en een einddatum. Een tijdelijke uitzondering die niet wordt beoordeeld, wordt vanzelf permanent.

## Veelgemaakte fouten

- Rechten verwijderen zonder dat de beheerder een werkend hulpaccount heeft.
- Eén gedeeld lokaal beheerderswachtwoord op alle laptops gebruiken. Lokale wachtwoorden moeten per toestel uniek zijn, bijvoorbeeld met Windows LAPS.
- Een softwareprobleem oplossen door de gebruiker weer beheerder te maken, zonder de oorzaak te zoeken.

## Controle achteraf

- Het commando `Get-LocalGroupMember -SID S-1-5-32-544` toont alleen de verwachte beheerders.
- Log in als gebruiker en controleer dat installaties en systeemwijzigingen een beheerdersmelding geven.
- Controleer dat de uitzonderingen in het register staan met eigenaar en einddatum.
---
id: browsers-centraal-verharden
title: Browsers centraal verharden: opgeslagen wachtwoorden, downloads en updates
category: security
subcategory: endpointbeveiliging
description: Beleidsinstellingen voor Microsoft Edge en Google Chrome die wachtwoordopslag, onveilige downloads en verouderde browserversies aanpakken.
kind: procedure
platform: Windows 10 en 11 met Microsoft Edge en Google Chrome
difficulty: gemiddeld
tech: [Microsoft Edge, Google Chrome, Groepsbeleid, Windows, Registry]
tags: [browser, edge, chrome, beleid, wachtwoorden, downloads, updates, hardening]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Google Chrome | https://www.google.com/chrome/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De browser is de dagelijkse ingang van het internet. Opgeslagen wachtwoorden, onveilige downloads en verouderde versies zijn drie risico's die je centraal kunt beperken. Edge en Chrome ondersteunen beheer via beleidsinstellingen (policies). Elke browser heeft eigen beleidsinstellingen, dus stel je ze voor beide in. Dit artikel laat zien welke instellingen je kiest en hoe je controleert dat ze actief zijn.

## Instellingen per risico

| Risico | Beleidsinstelling (voorbeeld) | Aanbevolen aanpak |
|---|---|---|
| Wachtwoorden in de browser | PasswordManagerEnabled | Uitschakelen (0) als de organisatie een wachtwoordkluis gebruikt |
| Gevaarlijke downloads | DownloadRestrictions | Waarde 1 blokkeert gevaarlijke downloads |
| Onveilige websites | SafeBrowsingProtectionLevel (Chrome), SmartScreenEnabled (Edge) | Bescherming verplicht aanzetten |
| Verouderde versie | RelaunchNotification | Waarde 1 meldt dat herstarten nodig is, waarde 2 dwingt dit na een termijn af |

De namen en waarden verschillen soms per browserversie. Controleer ze in de ADMX-sjablonen van de browser voordat je ze uitrolt.

## Instellen via het register

Groepsbeleid schrijft de instellingen naar het register. Op een testcomputer kun je het wachtwoordbeleid zo instellen, in een venster met beheerrechten:

```powershell
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v PasswordManagerEnabled /t REG_DWORD /d 0 /f
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v PasswordManagerEnabled /t REG_DWORD /d 0 /f
```

Let op: na het uitschakelen kunnen gebruikers geen nieuwe wachtwoorden meer opslaan, maar eerder opgeslagen wachtwoorden blijven staan en bruikbaar. Communiceer de wijziging vooraf, zodat gebruikers weten waar ze hun wachtwoorden voortaan bewaren.

## Controle in de browser

Open in Chrome de pagina `chrome://policy` en in Edge de pagina `edge://policy`. Daar zie je welke beleidsinstellingen actief zijn en of ze een geldige waarde hebben. Klik op de knop om het beleid opnieuw te laden als je net een wijziging hebt gedaan.

Controleer het register met:

```powershell
reg query "HKLM\SOFTWARE\Policies\Microsoft\Edge"
reg query "HKLM\SOFTWARE\Policies\Google\Chrome"
```

## Veelgemaakte fouten

- Alleen Chrome beveiligen en vergeten dat Edge op Windows ook beschikbaar is.
- Een beleid instellen en de browser niet herstarten. Sommige instellingen werken pas na een herstart.
- Downloads volledig blokkeren zonder een alternatief voor de gebruikers die legitiem bestanden moeten ophalen.

## Controle achteraf

- Op `edge://policy` en `chrome://policy` staan de ingestelde waarden met status OK.
- De opdrachten met `reg query` tonen de verwachte waarden.
- Na inloggen op een testsite biedt de browser niet meer aan het wachtwoord op te slaan.
---
id: macos-gatekeeper-filevault-sip
title: macOS-beveiliging voor beheerders: Gatekeeper, FileVault, SIP en XProtect
category: security
subcategory: endpointbeveiliging
description: De ingebouwde beveiligingslagen van macOS beschrijven en hun status in Terminal controleren met spctl, fdesetup en csrutil.
kind: command
platform: macOS
difficulty: gemiddeld
tech: [macOS, Terminal, spctl, fdesetup, csrutil]
tags: [macos, gatekeeper, filevault, sip, xprotect, terminal, endpoint, beheer]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Apple | https://www.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

macOS bevat meerdere beveiligingslagen die standaard aanstaan. Een beheerder hoeft ze niet zelf te bouwen, maar moet kunnen controleren of ze actief zijn. Een Mac waarop één laag is uitgeschakeld, is een zwakke schakel, vaak zonder dat de gebruiker het merkt. Dit artikel beschrijft de vier lagen en laat zien hoe je hun status vanuit Terminal opvraagt.

## De vier lagen

| Laag | Functie | Statuscontrole |
|---|---|---|
| Gatekeeper | Controleert of apps van een erkende ontwikkelaar komen en door Apple zijn gecontroleerd | `spctl --status` |
| FileVault | Versleutelt de opstartschijf | `fdesetup status` |
| System Integrity Protection (SIP) | Beschermt systeembestanden en -processen, ook tegen beheerders met root-rechten | `csrutil status` |
| XProtect | Herkent bekende malware met signatures die Apple bijwerkt | Versie uitlezen, zie hieronder |

## Status controleren in Terminal

Voer de drie statuscommando's achter elkaar uit. Ze wijzigen niets en vragen geen beheerrechten:

```bash
spctl --status
fdesetup status
csrutil status
```

Bij een goed ingestelde Mac lijkt de uitvoer op:

```text
assessments enabled
FileVault is On.
System Integrity Protection status: enabled.
```

De versie van XProtect lees je uit de Info.plist van de XProtect-bundel. Het pad kan per macOS-versie verschillen en nieuwere versies kunnen daarnaast een recentere XProtect-versie elders bijhouden. Controleer het pad eerst met `ls`:

```bash
ls /Library/Apple/System/Library/CoreServices/
defaults read /Library/Apple/System/Library/CoreServices/XProtect.bundle/Contents/Info.plist CFBundleShortVersionString
```

## Lagen inschakelen

- Gatekeeper: activeer met `sudo spctl --global-enable` (op oudere versies `sudo spctl --master-enable`). Schakel Gatekeeper op een zakelijk toestel nooit uit.
- FileVault: zet het aan via de beveiligingsinstellingen van macOS of via het beheersysteem. Sla de herstelsleutel op in het beheersysteem, zodat die niet alleen op het toestel staat.
- SIP: is alleen in te schakelen vanuit de Herstelmodus met `csrutil enable`. Schakel SIP nooit uit om een app te laten draaien. Zoek liever een beveiligde oplossing.

## Veelgemaakte fouten

- Gatekeeper uitschakelen omdat één app niet start. Beoordeel de uitzondering per app in plaats van de hele controle uit te zetten.
- FileVault activeren zonder dat de herstelsleutel is vastgelegd. Zonder herstelmogelijkheid kunnen de gegevens na wachtwoordverlies definitief ontoegankelijk zijn.
- Aannemen dat XProtect altijd up-to-date is. Controleer ook of automatische updates aanstaan.

## Controle achteraf

- De commando's `spctl`, `fdesetup` en `csrutil` geven de verwachte uitkomst.
- Met `softwareupdate --list` zie je welke systeemupdates klaarstaan.
- De herstelsleutel van FileVault staat in het beheersysteem en bevoegde beheerders kunnen hem opvragen.
---
id: smartphones-beveiligen-basis
title: Smartphones beveiligen: updates, schermvergrendeling en app-rechten
category: security
subcategory: endpointbeveiliging
description: Basismaatregelen voor zakelijke iOS- en Android-toestellen en de risico's van sideloading en verouderde versies.
kind: concept
platform: iOS en Android
difficulty: beginner
tech: [iOS, Android, MDM, Mobile Device Management]
tags: [smartphone, mobiel, ios, android, updates, schermvergrendeling, app-rechten, sideloading]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Apple | https://www.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Telefoons bevatten de zakelijke e-mail, bestanden en inloggegevens van medewerkers. Ze zijn daarom een aantrekkelijk doelwit. De meeste aanvallen lukken via verouderde software, een zwakke schermvergrendeling of apps met te veel rechten. Dit artikel beschrijft de basismaatregelen voor zakelijke iOS- en Android-toestellen, die je via een beheersysteem (MDM) afdwingt of in instructies aan gebruikers vastlegt.

## Basismaatregelen

| Maatregel | Waarom | Hoe afdwingen |
|---|---|---|
| Actuele besturingssysteemversie | Updates sluiten bekende kwetsbaarheden | Beheerbeleid voor updates, rapportage in MDM |
| Schermvergrendeling met een code | Beperkt toegang bij verlies of diefstal | Verplicht via het beheerprofiel |
| Biometrie als aanvulling | Handiger in gebruik, de code blijft de basis | Toestaan na instelling van de code |
| Automatisch vergrendelen | Voorkomt misbruik van een onbewaakt toestel | Korte wachttijd via het beheerprofiel |
| Zoek-mijn-functie | Toestel kan op afstand worden opgespoord of gewist | Controleren bij onboarding |
| Beperkte app-rechten | Apps krijgen alleen toegang tot wat ze nodig hebben | Periodieke controle van toegang tot locatie, camera en contacten |

## Sideloading en verouderde versies

Sideloading betekent apps installeren buiten de officiële appwinkel. Daarmee vervalt de controle die de winkel uitvoert. Sta dit op zakelijke toestellen niet toe. Installeer geen configuratieprofielen uit onbekende bronnen, want die kunnen certificaten en instellingen toevoegen die je niet beheert.

Een toestel dat geen beveiligingsupdates meer krijgt, is een risico. Controleer per model welke versie de fabrikant nog ondersteunt. Toestellen die niet meer worden bijgewerkt, haal je uit het zakelijke gebruik of vervang je.

## Stappen voor de beheerder

1. Registreer zakelijke toestellen in een MDM-oplossing voordat medewerkers er gegevens op zetten.
2. Verplicht een schermvergrendeling met code via het beheerprofiel.
3. Verplicht updates per beleid, voor zover platform en beheervorm dat toestaan.
4. Beperk installaties tot de zakelijke appwinkel of een goedgekeurde lijst.
5. Controleer halfjaarlijks de app-rechten en de versierapportage.

## Veelgemaakte fouten

- Een zakelijke e-mailapp installeren op een toestel zonder schermvergrendeling.
- Medewerkers laten kiezen of ze updates installeren. Dat leidt tot grote aantallen achterlopende toestellen.
- Apps bij de eerste start alle gevraagde rechten geven en dat nooit meer controleren.

## Controle achteraf

- Test op een testtoestel dat de schermvergrendeling een code vraagt.
- Het MDM-rapport toont per toestel de versie en of het voldoet aan het beleid.
- Verwijder ongebruikte configuratieprofielen en apps die niet meer nodig zijn.
---
id: veracrypt-versleutelde-containers
title: Versleutelde containers maken met VeraCrypt
category: security
subcategory: cryptografie
description: Een versleuteld volume aanmaken, koppelen en veilig gebruiken voor gevoelige bestanden op laptops en USB-sticks.
kind: procedure
platform: Windows 10 en 11 met VeraCrypt
difficulty: gemiddeld
tech: [VeraCrypt, AES, SHA-512, Windows, Versleuteling]
tags: [veracrypt, container, versleuteling, aes, volume, usb, laptop, gevoelige gegevens]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: VeraCrypt | https://www.veracrypt.fr/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VeraCrypt maakt een versleutelde container: een bestand dat zich gedraagt als een schijf. Gevoelige bestanden op een laptop of USB-stick zijn dan niet zonder wachtwoord te lezen, ook niet als de schijf in een andere computer wordt gestoken. Dit artikel beschrijft het aanmaken, koppelen en veilig afsluiten van een container. VeraCrypt is open-source; download het alleen van de officiële site.

## Voordat je begint

- Kies een wachtwoord van minimaal twintig tekens of een wachtwoordzin. Bewaar het in de wachtwoordkluis van de organisatie.
- Zorg voor een back-up van de bestanden. Een container waarvan het wachtwoord is vergeten, is niet te herstellen.
- Plaats het containerbestand niet in een gedeelde map die je zelf niet beheert.

## Container aanmaken

1. Start VeraCrypt en klik op Create Volume (de knoppen hieronder zijn de Engelse namen).
2. Kies Create an encrypted file container en daarna Standard VeraCrypt volume.
3. Kies een nieuwe bestandsnaam op een locatie die je beheert.
4. Laat het versleutelingsalgoritme op AES staan en het hash-algoritme op SHA-512.
5. Stel de grootte in, bijvoorbeeld 2 GB.
6. Voer het wachtwoord in.
7. Kies het bestandssysteem: NTFS of exFAT als er bestanden groter dan 4 GB in komen. Beweeg de muis willekeurig om willekeurige gegevens voor de sleutels te leveren en klik op Format. Dit formatteert alleen de nieuwe container.

Let op: als je een bestaand bestand kiest als containerlocatie, gaat dat bestand verloren; het wordt vervangen en niet versleuteld. Gebruik altijd een nieuwe bestandsnaam.

## Koppelen en afsluiten

1. Kies een vrije schijfletter in het hoofdvenster.
2. Klik op Select File, kies het containerbestand en klik op Mount.
3. Voer het wachtwoord in. Het volume verschijnt als schijf in Verkenner.
4. Ontkoppel na gebruik met Dismount All (in nieuwere versies Unmount All).

Vanaf de opdrachtregel ontkoppel je één volume met `/d` gevolgd door de schijfletter. Met `/q` sluit VeraCrypt daarna af:

```powershell
& "C:\Program Files\VeraCrypt\VeraCrypt.exe" /d X /q
```

Gebruik nooit de optie `/password` in een commando. Het wachtwoord kan dan in de opdrachtgeschiedenis en logboeken terechtkomen. Typ het wachtwoord in het venster.

## Veelgemaakte fouten

- Een gekoppelde container achterlaten bij het weggaan van de laptop. Ontkoppel altijd voordat je het toestel laat liggen.
- Het wachtwoord op een papiertje bij de laptop bewaren.
- Een bestaand bestand kiezen als containerlocatie en zo de inhoud verliezen.

## Controle achteraf

- Ontkoppel het volume en koppel het opnieuw met het wachtwoord. De bestanden moeten nog aanwezig zijn.
- Probeer te koppelen met een verkeerd wachtwoord. VeraCrypt moet dit weigeren.
- Bewaar een kopie van de ontkoppelde container op een tweede, beveiligde locatie.
---
id: bestanden-versleuteld-delen-7zip-aes
title: Gevoelige bestanden versleuteld delen met 7-Zip AES
category: security
subcategory: cryptografie
description: Een archief met AES-256 en versleutelde bestandsnamen maken en het wachtwoord via een ander kanaal delen met de ontvanger.
kind: command
platform: Windows 10 en 11 met 7-Zip
difficulty: beginner
tech: [7-Zip, AES-256, PowerShell, 7z-formaat]
tags: [7-zip, archief, aes, versleuteling, delen, wachtwoord, overdracht, 7z]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: 7-Zip | https://www.7-zip.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms moet een bestand naar een externe partij, terwijl er geen beveiligde portal beschikbaar is. Een versleuteld archief is dan een praktische tussenoplossing. Met 7-Zip maak je een 7z-archief dat de inhoud met AES-256 versleutelt en ook de bestandsnamen verbergt. Het wachtwoord hoort via een ander kanaal te gaan dan het archief zelf, bijvoorbeeld telefonisch.

## Het archief maken

Met `-p` zonder waarde vraagt 7-Zip om het wachtwoord, zodat dit niet in het commando staat. De optie `-mhe=on` versleutelt de koptekst met de bestandsnamen. Die optie geldt alleen voor het 7z-formaat:

```powershell
7z a -t7z -mhe=on -p "C:\Overdracht\rapport-2026.7z" "C:\Projecten\Rapport\*"
```

Staat 7z niet in PATH, gebruik dan het volledige pad, meestal `& "C:\Program Files\7-Zip\7z.exe"`. Let op: als het doelarchief al bestaat, voegt het commando bestanden toe aan dat archief in plaats van een nieuw archief te maken. Kies daarom een nieuwe naam.

## Controleren

Test het archief voordat je het verstuurt. Voer het wachtwoord opnieuw in; zo merk je ook een typefout. Bij een goed archief meldt 7-Zip `Everything is Ok`:

```powershell
7z t "C:\Overdracht\rapport-2026.7z"
```

Vraag ook de bestandslijst op. Omdat de bestandsnamen zijn versleuteld, moet 7-Zip om het wachtwoord vragen voordat het namen toont:

```powershell
7z l "C:\Overdracht\rapport-2026.7z"
```

## Wachtwoord delen

- Gebruik een willekeurig wachtwoord van minimaal zestien tekens. Een wachtwoordmanager kan het genereren.
- Verstuur het wachtwoord niet in dezelfde e-mail als het archief. Deel het telefonisch of via een ander kanaal.
- Controleer met de ontvanger dat je het juiste nummer of kanaal gebruikt voordat je het wachtwoord deelt.

## Veelgemaakte fouten

- Een ZIP-bestand beveiligen met de standaardversleuteling ZipCrypto. Die is zwak. Gebruik het 7z-formaat, of bij ZIP de optie `-tzip -mem=AES256`.
- Het wachtwoord rechtstreeks achter `-p` typen. Dat blijft zichtbaar in de commandogeschiedenis.
- Archief en wachtwoord samen via dezelfde mail verzenden.

## Controle achteraf

- `7z t` meldt `Everything is Ok`.
- Het archief vraagt om een wachtwoord voordat de bestandslijst verschijnt.
- Na uitpakken met `7z x archief.7z -o"C:\Uitpak"` zijn de bestanden compleet en te openen.
---
id: bootkits-secure-boot-measured-boot
title: Bootkits en firmware-aanvallen: waarom Secure Boot en measured boot helpen
category: security
subcategory: endpointbeveiliging
description: Hoe malware zich voor het besturingssysteem nestelt en hoe de vertrouwensketen bij het opstarten dat tegengaat, met Secure Boot en het TPM.
kind: concept
platform: Windows 10 en 11 op UEFI-hardware
difficulty: gevorderd
tech: [UEFI, Secure Boot, TPM 2.0, BitLocker, Windows]
tags: [bootkit, firmware, secure boot, measured boot, tpm, uefi, bitlocker, vertrouwensketen]
wp: [P2-K1-W1, P2-K2-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bootkit of firmware-aanval zet zich vast voordat het besturingssysteem start. Antivirus die pas daarna start, kan zulke malware vaak niet zien. Het effect is groot: malware in de firmware overleeft zelfs een herinstallatie van Windows. Secure Boot en measured boot vormen samen een vertrouwensketen die dit tegengaat. Dit artikel legt uit hoe die keten werkt en hoe je controleert of ze actief is.

## Hoe de keten werkt

1. De firmware (UEFI) controleert via Secure Boot de digitale handtekening van de bootloader. Code zonder vertrouwde handtekening, of die na ondertekening is gewijzigd, wordt niet gestart.
2. Bij measured boot wordt elke stap van het opstarten gemeten. De uitkomst wordt vastgelegd in de TPM-chip, de hardwarebeveiliging van het toestel.
3. De TPM geeft de BitLocker-sleutel alleen vrij als de metingen waaraan die is gebonden nog kloppen. Beheersystemen kunnen de metingen ook op afstand beoordelen.

Wijkt zo'n meting af, dan vraagt BitLocker om de herstelsleutel. Dat kan op een aanval wijzen, maar ook op een firmware- of configuratiewijziging.

## Controleren op Windows

Voer de commando's uit in PowerShell met beheerrechten. Het eerste geeft `True` of `False` voor Secure Boot; de melding dat de cmdlet niet wordt ondersteund, wijst op opstarten zonder UEFI:

```powershell
Confirm-SecureBootUEFI
```

Controleer de status van het TPM:

```powershell
Get-Tpm
```

Let op de velden TpmPresent, TpmReady en TpmEnabled. Alle drie moeten `True` zijn. De TPM-versie zie je in `tpm.msc`.

Controleer daarna of BitLocker op de systeemschijf actief is:

```powershell
manage-bde -status C:
```

## Stappen voor beheerders

1. Zet Secure Boot aan in de firmware-instellingen. Start Windows nog in legacy-modus, zet dan eerst de schijf om naar GPT (bijvoorbeeld met `mbr2gpt`), anders start het toestel niet meer. Zie het artikel over het beheerwachtwoord voor de firmware.
2. Controleer dat het TPM 2.0 aanwezig en actief is.
3. Schakel BitLocker in op de systeemschijf met het TPM als sleutelbeschermer.
4. Houd de firmware up-to-date via de fabrikant of een beheerd updateproces.
5. Zorg dat herstelsleutels in het beheersysteem staan. Een firmwarewijziging kan BitLocker om de herstelsleutel laten vragen.

Zet Secure Boot alleen uit als een specifieke, goedgekeurde toepassing dat vereist. Leg die uitzondering vast met een einddatum.

## Veelgemaakte fouten

- Denken dat antivirus voldoende is. Firmware-aanvallen zijn daar niet zichtbaar.
- Firmware-instellingen wijzigen zonder dat de BitLocker-herstelsleutel beschikbaar is.
- Een oud toestel met alleen een legacy-BIOS gebruiken als beveiligde werkplek. Secure Boot is daar niet beschikbaar, dus plan vervanging.

## Controle achteraf

- `Confirm-SecureBootUEFI` geeft `True`.
- `Get-Tpm` toont TpmReady als `True`.
- `manage-bde -status C:` toont dat de schijf versleuteld is en de bescherming actief is.
---
id: bios-uefi-beheerwachtwoord
title: BIOS/UEFI-beheerwachtwoord en opstartvolgorde beveiligen
category: security
subcategory: endpointbeveiliging
description: Voorkomen dat iemand met fysieke toegang vanaf USB opstart of firmware-instellingen wijzigt, met een beheerwachtwoord en een vaste opstartvolgorde.
kind: procedure
platform: Windows-werkstations en laptops met UEFI
difficulty: gemiddeld
tech: [UEFI, BIOS, BitLocker, PowerShell, Windows]
tags: [bios, uefi, beheerwachtwoord, opstartvolgorde, usb, fysieke beveiliging, firmware, bitlocker]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een laptop of werkstation waarvan de firmware niet beveiligd is, kan met een USB-stick worden opgestart. Daarmee kan iemand een ander besturingssysteem starten, bestanden kopiëren of firmware-instellingen wijzigen, zoals het uitschakelen van Secure Boot. Een beheerwachtwoord voor de firmware en een vaste opstartvolgorde voorkomen dat. Dit artikel beschrijft wat je instelt en hoe je dat controleert, los van de menu's van elke fabrikant.

## Welke instellingen

De menu's verschillen per fabrikant, maar deze onderdelen komen steeds terug:

| Onderdeel | Doel | Aanbevolen |
|---|---|---|
| Administrator- of Supervisor-wachtwoord | Beschermt de firmware-instellingen | Ingesteld, uniek per apparaat |
| Opstartvolgorde (Boot order) | Bepaalt welke bron eerst start | Interne schijf eerst |
| Opstarten vanaf USB of externe media | Voorkomt starten vanaf een stick | Uitgeschakeld |
| Secure Boot | Controleert de bootloader | Ingeschakeld |

## Procedure

1. Start het toestel in de firmware-instellingen. De toets verschilt per fabrikant, vaak F2, F10, Del of Esc tijdens het opstarten.
2. Stel het beheerwachtwoord in. Bewaar het in de wachtwoordkluis van de beheerder en niet op het toestel zelf.
3. Zet de interne schijf vooraan en schakel opstarten vanaf USB uit. Een eenmalig opstartmenu kan de volgorde omzeilen; beveilig of schakel het uit als de firmware dat biedt.
4. Sla de wijzigingen op en start opnieuw.

Let op: wijzigingen aan de firmware kunnen BitLocker in de herstelmodus zetten. Controleer vooraf dat de herstelsleutel beschikbaar is. Je kunt de bescherming ook tijdelijk onderbreken, in PowerShell met beheerrechten:

```powershell
Suspend-BitLocker -MountPoint "C:" -RebootCount 1
```

## Controle vanuit Windows

Controleer de firmwareversie. Die heb je nodig voor updates:

```powershell
Get-CimInstance -ClassName Win32_BIOS | Select-Object Manufacturer, SMBIOSBIOSVersion
```

Controleer na de wijziging in een venster met beheerrechten of de BitLocker-bescherming weer aanstaat:

```powershell
manage-bde -status C:
```

## Wachtwoord vergeten

Een vergeten firmware-wachtwoord is vaak niet op te lossen zonder de fabrikant, die om een eigendomsbewijs kan vragen. Daarom horen wachtwoorden in de kluis te staan, met een logboek van wie ze mag gebruiken.

## Veelgemaakte fouten

- Hetzelfde beheerwachtwoord op alle toestellen gebruiken. Dan levert één gelekt wachtwoord toegang tot alles.
- Opstarten vanaf USB uitzetten maar de opstartvolgorde niet controleren.
- Het wachtwoord niet vastleggen. Daardoor blijft het toestel onbeheerbaar als de beheerder vertrekt.

## Controle achteraf

- Open na een herstart de firmware-instellingen. Het wachtwoord moet worden gevraagd.
- Probeer op te starten vanaf een USB-stick, ook via het opstartmenu. Het toestel mag daar niet vanaf starten.
- Noteer de firmwareversie uit `Get-CimInstance` en plan updates via de fabrikant.
---
id: multifunctionele-printers-beveiligen
title: Multifunctionele printers beveiligen: beheerinterface, opslag en scan-naar-mail
category: security
subcategory: netwerk- en apparaatbeveiliging
description: Risico's van printers met webinterface, interne schijf en mailfunctie en de maatregelen daartegen, met controles vanaf de werkplek.
kind: procedure
platform: Multifunctionele printers met webinterface en netwerk
difficulty: gemiddeld
tech: [Printers, HTTPS, SMTP, VLAN, PowerShell]
tags: [printer, mfp, scannen, scan-naar-mail, webinterface, opslag, netwerk, segmentatie]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne multifunctionele printers zijn kleine computers. Ze hebben een webinterface, een interne schijf en vaak een mailfunctie. Ze staan vaak onbeheerd in het netwerk en worden zelden in de updatecyclus opgenomen. Een aanvaller die de printer overneemt, kan afdrukken en scans inzien of de mailfunctie misbruiken om documenten naar buiten te sturen. Dit artikel beschrijft de belangrijkste maatregelen en hoe je die controleert.

## Risico's en maatregelen

| Onderdeel | Risico | Maatregel |
|---|---|---|
| Webinterface | Standaardwachtwoord, onversleutelde verbinding | Wachtwoord wijzigen, alleen HTTPS toestaan |
| Interne schijf | Afgedrukte en gescande documenten blijven staan | Automatisch wissen, schijf laten versleutelen |
| Scan-naar-mail | Documenten gaan via een zwakke mailverbinding naar buiten | Vaste ontvangers, SMTP met TLS en een dienstaccount met beperkte rechten |
| Ongebruikte protocollen | FTP, Telnet en SNMP v1/v2c staan open | Uitschakelen; gebruik SNMPv3 als monitoring nodig is |
| Firmware | Bekende kwetsbaarheden | Updates via de fabrikant, vast onderhoudsmoment |

## Maatregelen

1. Verander het beheerwachtwoord en bewaar het in de wachtwoordkluis.
2. Zet de webinterface alleen op HTTPS en schakel HTTP en Telnet uit.
3. Schakel ongebruikte protocollen uit, zoals FTP en SNMP v1/v2c.
4. Stel scan-naar-mail in met een dienstaccount dat alleen mag verzenden. Beperk ontvangers tot het eigen domein.
5. Plaats printers in een apart VLAN en beperk met firewallregels of ACL's het verkeer: alleen printen vanaf de printserver of werkplekken, beheer vanaf het beheernetwerk en uitgaand alleen naar de nodige servers. Een VLAN alleen houdt gerouteerd verkeer niet tegen.
6. Schakel het automatisch wissen van tijdelijke gegevens op de interne schijf in.

## Controle vanaf de werkplek

Controleer vanaf een werkstation welke poorten open zijn. Het voorbeeld gebruikt het documentadres 192.0.2.50. Vervang dat door het IP-adres van je eigen printer.

```powershell
Test-NetConnection -ComputerName 192.0.2.50 -Port 23
Test-NetConnection -ComputerName 192.0.2.50 -Port 80
Test-NetConnection -ComputerName 192.0.2.50 -Port 443
```

Bij Telnet (poort 23) hoort `TcpTestSucceeded` op `False` te staan, bij HTTPS (poort 443) op `True`. Is poort 80 open, controleer dan dat die alleen doorverwijst naar HTTPS.

Met nmap controleer je meerdere poorten tegelijk. SNMP gebruikt UDP en vraagt een aparte scan; `open|filtered` geeft daarbij geen uitsluitsel. Poort 9100 (direct afdrukken) mag open zijn als je die gebruikt. Scan alleen apparaten die je organisatie beheert:

```bash
nmap -p 21,23,80,443,9100 192.0.2.50
sudo nmap -sU -p 161 192.0.2.50
```

## Veelgemaakte fouten

- Alleen het wachtwoord wijzigen en HTTP open laten staan.
- Scan-naar-mail sturen naar een privéadres of een extern adres dat niemand beheert.
- De printer in het gastennetwerk zetten met de fabrieksinstellingen.

## Controle achteraf

- `Test-NetConnection` op poort 23 geeft `False`.
- De webinterface is alleen bereikbaar via HTTPS.
- Het nieuwe beheerwachtwoord werkt en het standaardwachtwoord niet meer.
- Een testscan naar mail komt alleen aan bij de vaste ontvanger.
