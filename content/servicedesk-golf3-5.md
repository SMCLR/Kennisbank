---
id: servicedesk-usb-stick-geblokkeerd-beleid-uitleggen
title: Geblokkeerde USB-stick afhandelen en beleid uitleggen
category: servicedesk
subcategory: Gebruikersondersteuning en beveiligingsbeleid
description: Stappenplan om USB-opslagblokkades op Windows-werkplekken te herkennen, het veiligheidsbeleid klantvriendelijk uit te leggen en veilige alternatieven aan te bieden.
kind: procedure
platform: Windows 11 / Microsoft Intune / Active Directory
difficulty: beginner
tech: [Windows 11, Group Policy, Microsoft Intune, BitLocker, OneDrive]
tags: [usb geblokkeerd, usb stick werkt niet, removable storage, dlp beleid, device control, gpo usb blokkade, bitlocker to go, servicedesk communicatie, beveiligingsbeleid uitleggen, onedrive alternatief, incidentafhandeling]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [servicedesk-software-aanvraag-beoordelen-veiligheid-licentie, servicedesk-wachtwoordreset-identiteitscontrole-social-engineering, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Removable Storage Access Control | https://learn.microsoft.com/en-us/defender-endpoint/device-control-removable-storage-access-control | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een eindgebruiker meldt dat een USB-stick of externe harde schijf niet wordt geopend, alleen-lezen blijft of een toegang-geweigerd-melding geeft. Je stelt eerst vast of het om bewust beveiligingsbeleid gaat in plaats van een hardwarestoring, legt de reden begrijpelijk uit en helpt de gebruiker verder met een goedgekeurd alternatief.

## Oorzaak vaststellen en alternatieven kiezen

Niet elke USB-melding is een defecte poort. Vergelijk het gedrag met onderstaand overzicht voordat je troubleshooting op stuurprogramma's start.

| Situatie op werkplek | Zichtbaar gedrag | Waarschijnlijke oorzaak | Passend vervolg |
| --- | --- | --- | --- |
| Schijf verschijnt wel, toegang geweigerd | Melding dat locatie niet beschikbaar is of toegang is geweigerd | GPO of Intune Device Control blokkeert verwisselbare opslag | Beleid uitleggen en OneDrive of SharePoint aanbieden |
| Bestanden wel leesbaar, niet schrijfbaar | Kopieren naar USB mislukt met schrijfbeveiliging | Write-protect beleid zonder BitLocker To Go | Versleutelde bedrijfs-USB of cloudopslag gebruiken |
| Geen enkel USB-apparaat werkt op poort | Ook muis of toetsenbord krijgt geen stroom | Defecte USB-poort of uitgeschakelde poort in BIOS | Andere poort testen en hardware-incident registreren |
| Medewerker moet grote bestanden delen | Leverancier of klant heeft geen toegang tot intern netwerk | Geen standaarddeelmethode bekend bij gebruiker | Beveiligde deellink via SharePoint of goedgekeurd portaal |

## Beleid controleren op de werkplek

Controleer op de werkplek of verwisselbare opslag via Group Policy of Defender Device Control actief wordt geblokkeerd. Zo weet je zeker dat je geen tijd verliest aan driverinstallaties.

```powershell safe
# Controleer toegepaste beleidsinstellingen voor verwisselbare opslag
$policyPath = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices'
if (Test-Path $policyPath) {
    Get-ChildItem -Path $policyPath -Recurse | Get-ItemProperty
} else {
    Write-Output "Geen lokale GPO-sleutel voor RemovableStorageDevices gevonden."
}

# Controleer recente USB- en Device Control-meldingen in het logboek
Get-WinEvent -LogName 'Microsoft-Windows-Windows Defender/Operational' -MaxEvents 10 |
    Where-Object { $_.Id -in 1123, 1124, 5007 } |
    Select-Object TimeCreated, Id, Message
```

> [!VERIFIEER] De exacte Event ID's en registerpaden verschillen per configuratie (klassieke GPO tegenover Microsoft Intune Endpoint Security Device Control). Raadpleeg bij twijfel de beleidspagina in Intune of het interne KB-artikel.

## Klantvriendelijk gesprekssjabloon

Leg altijd het doel van het beleid uit zonder beschuldigend te klinken. Gebruikers accepteren een beperking sneller wanneer je direct een werkbare oplossing biedt.

```text safe
1. Erken het probleem:
   "Ik zie inderdaad dat de USB-stick op uw laptop wordt geblokkeerd door ons beveiligingsbeleid."

2. Leg kort het waarom uit:
   "We blokkeren onbeheerde USB-sticks om te voorkomen dat bedrijfsgegevens verloren gaan of malware via een stick op het netwerk terechtkomt."

3. Bied direct het alternatief:
   "Wilt u bestanden uitwisselen met een collega of externe partij? Dan kunt u dit veilig delen via OneDrive of SharePoint. Ik loop graag even met u door hoe u een tijdelijke deellink maakt."

4. Uitzondering benoemen indien noodzakelijk:
   "Als een fysieke USB-stick echt verplicht is voor een machine of leverancier, dan kan uw leidinggevende via TOPdesk een uitzondering aanvragen voor een versleutelde bedrijfs-USB."
```

## Voorbeeld

Een medewerker van Financiën meldt dat een privé-USB-stick met kwartaalcijfers niet opent op `PC-FIN-04.contoso.local` (`10.20.10.44`).

```text output
PS C:\> Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}'

Deny_Write   : 1
Deny_Read    : 1
Deny_Execute : 1
PSPath       : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}

TOPdesk registratie M2612-0142:
- Werkplek: PC-FIN-04.contoso.local (10.20.10.44)
- Bevinding: GPO blokkeert lezen, schrijven en uitvoeren op verwisselbare schijven.
- Actie: Beleid uitgelegd aan gebruiker; bestanden veilig gedeeld via SharePoint-map met verlooptijd van 7 dagen.
```

## Veelvoorkomende fouten

- Een medewerker tijdelijk lokale beheerrechten geven of de USB-blokkade zonder goedgekeurde wijziging opheffen.
- Zeggen dat "het gewoon niet mag van IT" zonder het risico op datalekken en ransomware uit te leggen.
- Vergeten te testen of de USB-poort zelf nog werkt met een muis, waardoor een hardwaredefect wordt aangezien voor beleid.
- Privé-USB-sticks zelf op een beheerwerkplek inpluggen om "even de bestanden over te zetten", waarmee je het beleid omzeilt.

## Controle achteraf

Bevestig samen met de gebruiker dat de bestanden via het goedgekeurde alternatief zijn overgezet en toegankelijk zijn. Sluit de melding in TOPdesk met categorie `Beveiligingsbeleid / Werkplek` en noteer of er eventueel een formele uitzonderingsaanvraag is ingediend.
---
id: servicedesk-software-aanvraag-beoordelen-veiligheid-licentie
title: Software-aanvraag beoordelen op veiligheid en licentie
category: servicedesk
subcategory: Aanvragen en licentiebeheer
description: Praktisch beoordelingskader voor de servicedesk om software-aanvragen te toetsen op veiligheid, licentievoorwaarden, privacy en beheerbaarheid.
kind: procedure
platform: Windows 11 / Microsoft Intune / TOPdesk
difficulty: gemiddeld
tech: [Microsoft Intune, Winget, Software Asset Management, TOPdesk, Windows 11]
tags: [software aanvraag, licentie controle, software beoordelen, sam, shadow it, avg verwerkersovereenkomst, freeware zakelijk gebruik, company portal, change aanvraag, servicedesk intake, security review]
wp: [B1-K2-W1, B1-K3-W1, P2-K1-W2]
related: [servicedesk-usb-stick-geblokkeerd-beleid-uitleggen, itil-incident-probleem-wijziging, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: NCSC Handreiking Veilig Softwarebeheer | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit stappenplan wanneer een medewerker vraagt om nieuwe software te installeren die niet in de standaard softwarecatalogus (zoals Intune Company Portal) staat. Een goede voorbeoordeling voorkomt illegaal licentiegebruik, onbeheerde kwetsbaarheden (Shadow IT) en datalekken via cloudtools.

## Beoordelingscriteria voor de servicedesk

Toets elke aanvraag systematisch op onderstaande vijf onderdelen voordat je deze doorzet naar tweedelijn, applicatiebeheer of de Functionaris Gegevensbescherming.

| Criterium | Controlevraag | Groen licht voor standaardverwerking | Escalatie of afwijzing nodig |
| --- | --- | --- | --- |
| Bestaand alternatief | Biedt een goedgekeurde app al dezelfde functie? | Gebruiker kan werken met bestaande tool uit catalogus | Nieuwe app nodig wegens aantoonbare functionele eis |
| Licentievorm | Is zakelijk gebruik toegestaan en is er budget? | Geldige bedrijfslicentie of open-source met zakelijke licentie | Alleen gratis voor privegebruik of ontbrekende goedkeuring |
| Veiligheid en herkomst | Is de uitgever betrouwbaar en digitaal ondertekend? | Bekende leverancier met actief update- en patchbeleid | Onbekende downloadsite, verouderde software of geen updates |
| Privacy en AVG | Verwerkt de tool persoons- of bedrijfsgegevens in de cloud? | Lokale verwerking zonder externe opslag van gevoelige data | Cloud-AI of SaaS zonder verwerkersovereenkomst (DPA) |
| Beheerbaarheid | Kan de app stil worden uitgerold en gepatched? | MSI, MSIX of Winget-pakket beschikbaar voor Intune | Handmatige installer per gebruiker met adminrechten nodig |

## Bestaande installaties en pakketinformatie controleren

Controleer eerst of de gevraagde software of een goedgekeurd alternatief al op het systeem of via de standaard pakketbron beschikbaar is.

```powershell safe
# Zoek goedgekeurde pakketinformatie via Winget zonder iets te installeren
winget search "PDF" --source winget

# Controleer welke applicaties al op de werkplek zijn geinstalleerd
Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
                 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' |
    Where-Object { $_.DisplayName -match 'Adobe|PDF|Reader|Foxit' } |
    Select-Object DisplayName, DisplayVersion, Publisher
```

> [!VERIFIEER] Veel populaire hulpprogramma's zijn gratis voor persoonlijk gebruik maar vereisen in een bedrijfsnetwerk een betaalde licentie. Controleer altijd de actuele EULA op de officiele website van de leverancier voordat je akkoord adviseert.

## Intakeformulier voor escalatie als wijzigingsverzoek

Wanneer de software nog niet is vrijgegeven, leg je de onderstaande gegevens volledig vast in het TOPdesk-wijzigingsverzoek. Zo hoeft de tweedelijn of security officer niet opnieuw terug te bellen.

```text safe
Aanvraag nieuwe software (RFC-voorbereiding):
- Aanvrager en afdeling: [Naam medewerker / Afdeling]
- Budgethouder akkoord: [Naam manager + datum akkoord]
- Naam software en versie: [Exacte naam + versienummer]
- Leverancier en officiele URL: [https://...]
- Zakelijke noodzaak: [Welk werkproces wordt hiermee opgelost?]
- Bestaand alternatief besproken: [Ja/Nee, reden waarom alternatief niet volstaat]
- Licentiemodel en kosten: [Per gebruiker / per apparaat / open-source + prijs]
- Gegevensverwerking: [Lokaal of cloud? Persoonsgegevens betrokken?]
- Aantal benodigde werkplekken: [Aantal gebruikers of apparaten]
```

## Voorbeeld

Een HR-medewerker op `WS-HR-12.contoso.local` (`10.20.10.62`) vraagt een online gratis PDF-converter aan om arbeidscontracten samen te voegen.

```text output
Beoordeling TOPdesk aanvraag W2612-0088 (WS-HR-12.contoso.local):
1. Bestaand alternatief : Adobe Acrobat Standard is al beschikbaar in Company Portal (3 vrije licenties).
2. Licentievorm         : Aangevraagde tool is freeware voor privegebruik; zakelijk gebruik niet toegestaan.
3. Veiligheid & AVG     : Aangevraagde online tool uploadt PDF-bestanden naar externe servers buiten de EU.
4. Besluit servicedesk  : Online tool afgewezen wegens AVG-risico (persoonsgegevens in contracten).
5. Vervolgactie         : Goedgekeurde Adobe Acrobat-licentie toegewezen na akkoord HR-manager.
```

## Veelvoorkomende fouten

- Een gratis download van een willekeurige verzamelwebsite installeren zonder te controleren op adware of zakelijke licentiebeperkingen.
- Een aanvraag direct doorzetten naar de tweedelijn zonder zakelijke onderbouwing of akkoord van de budgethouder.
- Over het hoofd zien dat een browserextensie of AI-plugin dezelfde privacy- en beveiligingsrisico's heeft als desktopsoftware.
- Software handmatig installeren op een enkele laptop zonder deze op te nemen in patchbeheer, waardoor verouderde versies blijven staan.

## Controle achteraf

Controleer bij toewijzing via Intune of Software Center of de applicatie correct op de werkplek verschijnt en zonder foutmelding start. Documenteer het licentie-aantal, de goedkeuring van de manager en de definitieve uitkomst in het TOPdesk-ticket.
---
id: servicedesk-wachtwoordreset-identiteitscontrole-social-engineering
title: Wachtwoordreset uitvoeren met identiteitscontrole tegen social engineering
category: servicedesk
subcategory: Identiteitsbeheer en informatiebeveiliging
description: Veilige servicedeskprocedure voor identiteitscontrole bij wachtwoord- en MFA-resets om social engineering en ongeautoriseerde accountovername te voorkomen.
kind: procedure
platform: Active Directory / Microsoft Entra ID
difficulty: beginner
tech: [Active Directory, Microsoft Entra ID, MFA, TOPdesk, PowerShell]
tags: [wachtwoordreset, password reset, identiteitscontrole, social engineering, pretexting, mfa reset, vishing, beller verifieren, account takeover, servicedesk security, entra id, active directory]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [aanmelden-domeinverbinding-diagnosepad, servicedesk-usb-stick-geblokkeerd-beleid-uitleggen, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Self-Service Password Reset en Helpdesk Verificatie | https://learn.microsoft.com/en-us/entra/identity/authentication/concept-sspr-howitworks | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij elk verzoek om een wachtwoordreset, account-unlock of MFA-reset via telefoon, chat of balie. De servicedesk is een geliefd doelwit voor social engineers (vishing en pretexting); een consequente identiteitscontrole voorkomt dat een aanvaller toegang krijgt tot het bedrijfsnetwerk.

## Verificatiemethoden en betrouwbaarheid

Vertrouw nooit op gegevens die openbaar op LinkedIn, de bedrijfswebsite of in een e-mailhandtekening staan (zoals naam, functie of afdeling). Combineer altijd minimaal twee onafhankelijke verificatiepunten of gebruik een out-of-band terugbelactie.

| Verificatiemethode | Betrouwbaarheid | Wanneer toepassen | Aandachtspunt tegen misbruik |
| --- | --- | --- | --- |
| Terugbellen op geregistreerd nummer | Hoog | Telefonische wachtwoordreset of MFA-reset | Gebruik uitsluitend het nummer uit HR/TOPdesk, nooit een nummer dat de beller opgeeft |
| Videogesprek met geldig ID of bedrijfspas | Hoog | MFA-reset, nieuwe medewerker of afwijkend verzoek | Controleer gezicht, pasfoto en actieve dienstverbandstatus |
| Bevestiging door direct leidinggevende | Hoog | Gebruiker kan eigen geregistreerde telefoon niet bereiken | Bel de leidinggevende zelf op het interne geregistreerde nummer |
| Kennisvragen (geboortedatum, afdeling) | Laag | Alleen als aanvullende check, nooit als enige basis | Makkelijk te achterhalen via datalekken of openbare profielen |

## Rode vlaggen van social engineering herkennen

Onderbreek het proces direct en escaleer naar het beveiligingsteam als je een of meer van de volgende signalen herkent.

```text safe
Signalen van mogelijke social engineering (vishing / pretexting):
- Extreme haast of druk: "Ik sta voor een directiepresentatie, dit moet binnen twee minuten!"
- Naamvallen (authority bias): "De directeur heeft gezegd dat je dit direct zonder vragen moet regelen."
- Weigeren van terugbelprocedure: "Mijn zakelijke nummer staat doorgeschakeld, bel me op dit nieuwe nummer."
- Combinatieverzoek: Zowel een wachtwoordreset als een MFA-reset naar een onbekend prive-apparaat vragen.
- Achtergrondverhaal om vragen te ontwijken: Boos worden of schuldgevoel aanpraten bij standaardcontroles.
```

## Accountstatus controleren en veilig resetten

Controleer eerst de status van het account in Active Directory (bijvoorbeeld of het account alleen vergrendeld is of ook verlopen). Stel daarna pas na geslaagde verificatie een sterk tijdelijk wachtwoord in met verplichte wijziging bij eerste aanmelding.

```powershell safe
# Controleer accountstatus op domeincontroller (alleen lezen)
Get-ADUser -Identity 'j.bakker' -Properties LockedOut, Enabled, PasswordExpired, PasswordLastSet, AccountExpirationDate |
    Select-Object SamAccountName, Enabled, LockedOut, PasswordExpired, PasswordLastSet, AccountExpirationDate
```

```powershell change admin
# Alleen uitvoeren NA volledige identiteitscontrole en registratie in TOPdesk
$tempPass = Read-Host -Prompt "Voer gegenereerd eenmalig wachtwoord in" -AsSecureString
Set-ADAccountPassword -Identity 'j.bakker' -Reset -NewPassword $tempPass
Set-ADUser -Identity 'j.bakker' -ChangePasswordAtLogon $true
Unlock-ADAccount -Identity 'j.bakker'
```

> [!VERIFIEER] In cloud-only of hybride Microsoft Entra ID-omgevingen kan een Temporary Access Pass (TAP) veiliger en verplicht zijn in plaats van een handmatige wachtwoordreset. Controleer het interne IAM-beleid voor jouw omgeving.

## Voorbeeld

Gebruiker `j.bakker` belt vanaf een onbekend nummer voor een wachtwoordreset op `DC-01.contoso.local` (`10.20.10.5`). De medewerker volgt de terugbelprocedure.

```text output
TOPdesk incident M2612-0195 - Wachtwoordreset j.bakker
10:14 Beller meldt vergeten wachtwoord vanaf onbekend 06-nummer.
10:15 Servicedesk weigert directe reset en belt geregistreerd zakelijk nummer uit HR-register.
10:16 Gebruiker neemt op via geregistreerd nummer en bevestigt personeelsnummer en meldingscode.
10:17 Accountstatus op DC-01.contoso.local: Enabled=True, LockedOut=True, PasswordExpired=False.
10:18 Tijdelijk wachtwoord ingesteld met ChangePasswordAtLogon=True en account ontgrendeld.
10:21 Gebruiker succesvol aangemeld en direct nieuw persoonlijk wachtwoord gekozen.
```

## Veelvoorkomende fouten

- Een tijdelijk wachtwoord naar een onbekend privé-e-mailadres of via SMS naar een door de beller genoemd nieuw telefoonnummer sturen.
- De optie `ChangePasswordAtLogon` vergeten aan te vinken, waardoor het tijdelijke wachtwoord blijvend actief blijft.
- Geen beveiligingsincident melden wanneer een beller de verificatie weigert en direct ophangt (dit is vaak een mislukte aanvalspoging).
- Een beheerdersaccount (Tier 0 of admin-account) via de standaard eerstelijnsprocedure resetten in plaats van via de strengere tweedelijnsprocedure.

## Controle achteraf

Controleer na het resetten of het account niet meer vergrendeld is en of `PasswordLastSet` bijgewerkt is zodra de gebruiker het nieuwe wachtwoord heeft ingesteld.

```powershell safe
Get-ADUser -Identity 'j.bakker' -Properties LockedOut, PasswordLastSet, pwdLastSet |
    Select-Object SamAccountName, LockedOut, PasswordLastSet, pwdLastSet
```
---
id: servicedesk-out-of-office-automatisch-antwoord-instellen-hulp
title: Out-of-Office automatisch antwoord instellen en ondersteunen
category: servicedesk
subcategory: E-mail en samenwerkingsondersteuning
description: Werkwijze om gebruikers te helpen bij automatische antwoorden in Outlook en om een afwezigheidsmelding beheerd in te stellen via Exchange Online.
kind: procedure
platform: Microsoft 365 / Exchange Online / Outlook
difficulty: beginner
tech: [Microsoft 365, Exchange Online, Outlook, PowerShell, Exchange Admin Center]
tags: [out of office, automatisch antwoord, afwezigheidsmelding, automatic replies, outlook oof, exchange online, mailbox autoreply, ziektemelding mailbox, externe afzenders, microsoft 365, servicedesk hulp]
wp: [B1-K1-W3, B1-K2-W2, B1-K3-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-wachtwoordreset-identiteitscontrole-social-engineering, topdesk-meldingen-registreren-eerste-tweedelijn, kennisartikel-schrijven-kb]
status: general
errorcodes: []
source: Microsoft Learn Set-MailboxAutoReplyConfiguration | https://learn.microsoft.com/en-us/powershell/module/exchange/set-mailboxautoreplyconfiguration | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer een gebruiker hulp vraagt bij het instellen van een Out-of-Office-melding (automatisch antwoord) in Outlook, of wanneer een leidinggevende verzoekt om een afwezigheidsmelding te plaatsen voor een onverwacht zieke of afwezige medewerker.

## Instelopties voor interne en externe afzenders

Een goede afwezigheidsmelding voorkomt dat interne collega's of klanten onnodig wachten en beschermt tegelijk tegen het lekken van interne gegevens aan onbekende afzenders.

| Instelling | Bereik | Aanbevolen gebruik | Aandachtspunt |
| --- | --- | --- | --- |
| Binnen mijn organisatie | Interne afzenders (`contoso.local`) | Vermeld waarnemer, afdeling en verwachte terugkeer | Houd de tekst zakelijk en noem nooit medische redenen |
| Buiten mijn organisatie (Alleen contactpersonen) | Bekende externe relaties | Veilige keuze bij gevoelige functies | Nieuwe externe klanten ontvangen geen melding |
| Buiten mijn organisatie (Iedereen) | Alle externe afzenders | Publieke functies zoals verkoop of support | Verwijs liever naar algemeen afdelingsadres dan naar privegegevens |
| Alleen verzenden binnen tijdsbereik | Start- en einddatum | Vakanties en geplande afwezigheid | Automatisch uitschakelen voorkomt vergeten meldingen |

## Huidige status controleren en instellen via Exchange Online

Wanneer de gebruiker zelf toegang heeft, begeleid je de gebruiker via Outlook (`Bestand` of `Instellingen` naar `Automatische antwoorden`). Alleen na aantoonbare schriftelijke opdracht van de leidinggevende (vastgelegd in TOPdesk) stel je dit als beheerder in via Exchange Online PowerShell.

```powershell safe
# Controleer huidige Out-of-Office-instellingen van een postvak
Get-MailboxAutoReplyConfiguration -Identity 'm.devries@contoso.local' |
    Select-Object Identity, AutoReplyState, StartTime, EndTime, ExternalAudience
```

```powershell change admin
# Stel gepland automatisch antwoord in na schriftelijk akkoord van leidinggevende
$intern = "Ik ben afwezig tot en met 12 december. Voor dringende zaken kunt u contact opnemen met servicedesk@contoso.local."
$extern = "Dank voor uw bericht. Ik ben momenteel afwezig. Voor dringende vragen bereikt u ons team via info@contoso.local."

Set-MailboxAutoReplyConfiguration -Identity 'm.devries@contoso.local' `
    -AutoReplyState Scheduled `
    -StartTime "2026-12-03 08:00:00" `
    -EndTime "2026-12-12 18:00:00" `
    -InternalMessage $intern `
    -ExternalMessage $extern `
    -ExternalAudience All
```

> [!VERIFIEER] De menupaden verschillen tussen Classic Outlook, New Outlook en Outlook on the Web (OWA). Daarnaast vereist `Set-MailboxAutoReplyConfiguration` de Exchange Online PowerShell-module (`Connect-ExchangeOnline`) en passende beheerrechten.

## Sjabloon voor professionele afwezigheidsmelding

Stuur deze voorbeeldtekst mee in het ticket als een gebruiker of manager vraagt om een nette formulering.

```text safe
Intern bericht:
Beste collega,
Ik ben afwezig van [startdatum] tot en met [einddatum]. Uw bericht wordt niet automatisch doorgestuurd.
Voor dringende zaken kunt u terecht bij [naam vervanger] via [e-mailadres vervanger] of [telefoonnummer afdeling].

Extern bericht:
Geachte heer/mevrouw,
Hartelijk dank voor uw e-mail. Ik ben momenteel niet op kantoor en lees mijn e-mail niet.
Voor dringende vragen neemt u contact op met onze afdeling via [algemeen e-mailadres] of [algemeen telefoonnummer].
```

## Voorbeeld

Een teamleider dient via TOPdesk een goedgekeurd verzoek in om een afwezigheidsmelding te plaatsen voor `m.devries@contoso.local` tijdens onverwachte afwezigheid.

```text output
PS C:\> Get-MailboxAutoReplyConfiguration -Identity 'm.devries@contoso.local' | Format-List AutoReplyState,StartTime,EndTime,ExternalAudience,InternalMessage

AutoReplyState   : Scheduled
StartTime        : 3-12-2026 08:00:00
EndTime          : 12-12-2026 18:00:00
ExternalAudience : All
InternalMessage  : <html><body>Ik ben afwezig tot en met 12 december. Voor dringende zaken kunt u contact opnemen met servicedesk@contoso.local.</body></html>
```

## Veelvoorkomende fouten

- Een automatisch antwoord voor een andere medewerker instellen zonder schriftelijke goedkeuring van de leidinggevende of HR.
- De reden van afwezigheid (zoals ziekte of medische details) in de melding zetten, wat in strijd is met privacyregels.
- Alleen het interne tabblad invullen en vergeten het vinkje voor externe afzenders aan te zetten.
- Verwachten dat dezelfde afzender bij elke testmail opnieuw een antwoord krijgt (Exchange stuurt standaard maar eenmaal per afzender per ingeschakelde periode een automatisch antwoord).

## Controle achteraf

Verifieer met `Get-MailboxAutoReplyConfiguration` dat `AutoReplyState` op `Scheduled` of `Enabled` staat en dat de tijden in de juiste tijdzone staan. Bevestig de instelling schriftelijk aan de aanvrager in TOPdesk.

```powershell safe
Get-MailboxAutoReplyConfiguration -Identity 'm.devries@contoso.local' |
    Format-List AutoReplyState, StartTime, EndTime, ExternalAudience
```
---
id: servicedesk-printer-scan-to-email-storing-diagnosepad
title: Scan-to-email storing op multifunctionele printer oplossen
category: servicedesk
subcategory: Printers en randapparatuur
description: Gestructureerd diagnosepad om fouten bij scan-to-email op multifunctionele netwerkprinters te lokaliseren tussen apparaat, DNS, firewall en SMTP-relay.
kind: troubleshooting
platform: Windows Server / Microsoft 365 / Netwerkprinters (MFP)
difficulty: gemiddeld
tech: [SMTP, TLS, DNS, Microsoft 365, MFP-printers, PowerShell]
tags: [scan to email, printer scant niet, smtp relay, mfp storing, smtp auth, direct send, poort 587, poort 25, tls fout printer, spf record, troubleshoot printer, servicedesk diagnosepad]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
related: [dns-werkt-niet-diagnosepad, geen-internet-diagnosepad, email-outlook-problemen-diagnosepad, oplossing-documenteren-escaleren]
status: general
errorcodes: []
source: Microsoft Learn Multifunctioneel apparaat instellen voor e-mail | https://learn.microsoft.com/en-us/exchange/mail-flow-best-practices/how-to-set-up-a-multifunction-device-or-application-to-send-email-using-microsoft-365-or-office-365 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer gebruikers documenten op een multifunctionele printer (MFP) scannen naar e-mail, maar de scan niet aankomt of de printer een verzend- of serverfout meldt. Door laag voor laag te testen voorkom je onnodig herstarten en lever je bij escalatie direct bruikbare diagnosegegevens aan.

## Diagnosepad van printer naar mailserver

Werk van onder naar boven door de lagen heen en noteer de exacte foutmelding van het printerdisplay of het logboek in de webinterface van de MFP.

| Diagnoselaag | Controlevraag | Typische foutmelding of symptoom | Eerste vervolgstap |
| --- | --- | --- | --- |
| Bestand en ontvanger | Is het scanbestand te groot of is het adres fout? | Bounce of `552 Message size exceeds limit` | Scanresolutie verlagen naar 200 DPI en adres controleren |
| Netwerk en DNS | Bereikt de printer de gateway en DNS-server? | `Cannot resolve SMTP host` of timeout | IP, subnet, gateway en DNS op de MFP controleren |
| Poort en firewall | Staat uitgaand verkeer op poort 25 of 587 open? | `Connection timed out` of `Connection refused` | Poortbereikbaarheid testen vanaf hetzelfde VLAN of relayserver |
| TLS en authenticatie | Kloppen wachtwoord, TLS-versie en afzenderadres? | `535 5.7.3 Authentication unsuccessful` of TLS-fout | Serviceaccount, TLS 1.2+ en SMTP AUTH-status controleren |
| Mailflow en spamfilter | Wordt het bericht tegengehouden als spam of geweigerd? | Scan lukt op printer, maar ontvanger krijgt niets | Message Trace en SPF-record voor publiek IP controleren |

## Netwerk, DNS en SMTP-verbinding testen

Test vanaf een beheer- of relayserver (bijvoorbeeld `SRV-01`) of de printer bereikbaar is, of DNS de mailserver juist oplost en of de SMTP-poort reageert.

```powershell safe
# 1. Controleer bereikbaarheid van de multifunctionele printer
Test-NetConnection -ComputerName 10.20.10.45 -Port 443

# 2. Controleer DNS-resolutie voor SMTP-host en SPF-record
Resolve-DnsName -Name 'smtp.office365.com' -Type A
Resolve-DnsName -Name 'contoso.local' -Type TXT

# 3. Test TCP-verbinding met de interne SMTP-relay of Microsoft 365 submission-poort
Test-NetConnection -ComputerName 'SRV-MAIL-01.contoso.local' -Port 25
Test-NetConnection -ComputerName 'smtp.office365.com' -Port 587
```

## Overzicht verzendmethoden naar Microsoft 365

Controleer in de documentatie welke verzendmethode de organisatie gebruikt voordat je instellingen wijzigt op de printer.

```text safe
1. Interne SMTP-relay (meest gebruikelijk in grotere netwerken):
   MFP (10.20.10.45) -> Interne relay SRV-MAIL-01.contoso.local (poort 25) -> Microsoft 365 connector.
   Voordeel: printer hoeft geen directe internettoegang of moderne OAuth-ondersteuning te hebben.

2. Microsoft 365 Direct Send (alleen interne ontvangers):
   MFP -> MX-record van organisatie (poort 25, TLS 1.2).
   Vereiste: publiek IP-adres van het kantoor staat in het SPF-record.

3. SMTP AUTH Client Submission:
   MFP -> smtp.office365.com (poort 587, STARTTLS, gelicentieerd serviceaccount).
   Let op: vereist ingeschakelde SMTP AUTH op de mailbox en compatibele Conditional Access.
```

> [!VERIFIEER] Microsoft beperkt en faseert verouderde Basic Authentication voor SMTP AUTH in Exchange Online uit. Controleer per tenant of SMTP AUTH nog is toegestaan, of dat een interne relay, Direct Send of High Volume Email (HVE) verplicht is.

## Voorbeeld

Gebruikers op verdieping 2 melden dat scan-to-email op `MFP-02` (`10.20.10.45`) sinds vanochtend mislukt. De beheerder test de verbinding vanaf `SRV-01` en leest het SMTP-logboek van de printer uit.

```text output
PS C:\> Test-NetConnection -ComputerName 'smtp.office365.com' -Port 587
ComputerName     : smtp.office365.com
RemoteAddress    : 52.97.133.226
RemotePort       : 587
TcpTestSucceeded : True

MFP-02 (10.20.10.45) Verzendlijst / Foutlogboek:
2026-12-02 09:42:11 | Job #418 | From: scan@contoso.local | To: k.janssen@contoso.local
SMTP Error: 535 5.7.139 Authentication unsuccessful, SmtpClientAuthentication is disabled for the Tenant.

Conclusie: Netwerk en poort 587 werken. De fout zit in de Exchange Online authenticatie-instelling
voor het serviceaccount scan@contoso.local. Geescaleerd naar tweedelijn mailbeheer met foutcode 535 5.7.139.
```

## Veelvoorkomende fouten

- Alleen naar het printerdisplay kijken zonder het gedetailleerde SMTP-logboek in de webinterface van de MFP uit te lezen.
- Vergeten dat de printer in een apart printer-VLAN staat met andere firewallregels dan de eigen beheerlaptop.
- Een verouderde printer met alleen TLS 1.0/1.1 direct aan Microsoft 365 proberen te koppelen zonder firmware-update of interne relay.
- Het probleem direct als opgelost markeren na een geslaagde interne testscan zonder te controleren of externe verzending (indien vereist) ook werkt.

## Controle achteraf

Voer na de aanpassing een testscan van 1 pagina uit naar een intern testadres en controleer in het printerlogboek op status `OK / Sent`. Verifieer dat de e-mail inclusief PDF-bijlage binnenkomt zonder spamwaarschuwing en leg de oorzaak en definitieve configuratie vast in TOPdesk.
