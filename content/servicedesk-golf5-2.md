---
id: servicedesk-teams-kanaal-bestanden-sharepoint-koppeling
title: Microsoft Teams-kanaalbestanden en SharePoint-koppeling ondersteunen
category: servicedesk
subcategory: Microsoft 365 en samenwerking
description: Legt uit hoe bestanden in Microsoft Teams-kanalen worden opgeslagen in SharePoint Online en hoe je synchronisatie- en rechtenproblemen oplost.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft Teams, SharePoint Online, OneDrive, Windows Verkenner]
tags: [teams, sharepoint, bestanden, kanaal, onedrive, synchronisatie, rechten, snelkoppeling, documentbibliotheek, files, sync, permissions]
wp: [B1-K3-W1, B1-K3-W2]
related: [servicedesk-schermopname-foutmelding-uitvragen-gebruiker, servicedesk-sneltoetsen-windows-office-gebruikersinstructie, email-outlook-problemen-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Learn Teams en SharePoint-integratie | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een gebruiker meldt dat bestanden in een Microsoft Teams-kanaal niet zichtbaar zijn, niet synchroniseren met Windows Verkenner of een toegangsweigering geven. Bestanden in Teams staan technisch altijd op de achtergrond in SharePoint Online; door die koppeling te kennen los je meldingen sneller en structureel op.

## Hoe Teams en SharePoint samenwerken

Elk team in Microsoft Teams krijgt automatisch een bijbehorende SharePoint-teamsite met een standaard documentbibliotheek (`Gedeelde documenten`). Het type kanaal bepaalt waar de bestanden landen en hoe rechten worden beheerd.

| Kanaaltype | SharePoint-locatie | Mapstructuur | Rechtenbeheer |
| --- | --- | --- | --- |
| Standaardkanaal | Hoofdsite van het team | Eigen map in `Gedeelde documenten` | Gelijk aan leden van het hele team |
| Privékanaal | Aparte SharePoint-site | Eigen documentbibliotheek op aparte site | Alleen leden van het privékanaal |
| Gedeeld kanaal | Aparte SharePoint-site | Eigen documentbibliotheek voor intern en extern | Specifiek per gedeeld kanaal |

## Diagnose en herstelstappen

1. Laat de gebruiker in het Teams-kanaal naar het tabblad **Bestanden** (of **Gedeeld**) gaan en kies **Openen in SharePoint**. Werkt het daar wel, dan ligt de oorzaak vrijwel zeker bij de lokale Teams- of OneDrive-client.
2. Controleer of de gebruiker **Snelkoppeling toevoegen aan OneDrive** gebruikt (aanbevolen voor toegang op meerdere apparaten) of de oudere knop **Synchroniseren**. Combineer beide nooit voor dezelfde bibliotheek.
3. Controleer lokaal op te lange bestandspaden of vastgelopen OneDrive-synchronisatie met onderstaand script.

```powershell safe
$syncRoot = Join-Path $env:USERPROFILE "Contoso"
if (Test-Path $syncRoot) {
    Get-ChildItem -Path $syncRoot -Recurse -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName.Length -gt 240 } |
        Select-Object @{Name="Lengte";Expression={$_.FullName.Length}}, FullName
} else {
    Write-Output "Synchronisatiemap niet gevonden onder $syncRoot"
}
Get-Process -Name OneDrive -ErrorAction SilentlyContinue | Select-Object Name, Id, StartTime
```

Als de OneDrive-client vastloopt of statusiconen blijven hangen, reset je de synchronisatie-engine zonder lokale bestanden te verwijderen.

```cmd change
%localappdata%\Microsoft\OneDrive\onedrive.exe /reset
```

Start OneDrive na ongeveer één minuut opnieuw als het wolkje in het systeemvak niet vanzelf terugkomt.

```cmd safe
%localappdata%\Microsoft\OneDrive\onedrive.exe
```

> [!VERIFIEER] In recente versies van Microsoft Teams kan het tabblad **Bestanden** de naam **Gedeeld** hebben en kan de knop **Synchroniseren** via beleid zijn uitgeschakeld ten gunste van **Snelkoppeling toevoegen aan OneDrive**. Controleer de geldende Microsoft 365-tenantinstellingen voordat je een werkinstructie geeft.

## Voorbeeld

Een medewerker op `PC-HR-04.contoso.local` meldt dat nieuwe Word-documenten in het Teams-kanaal `Project-Alpha` niet in Windows Verkenner verschijnen.

```text output
Werkplek: PC-HR-04.contoso.local
Gebruiker: j.devries@contoso.local
SharePoint-URL: https://contoso.sharepoint.com/sites/Project-Alpha/Gedeelde%20documenten/General

Lengte FullName
------ --------
   268 C:\Users\j.devries\Contoso\Project-Alpha - General\2026\Contracten\Definitief\Bijlage_Leverancier_Definitief_v4.docx

Name     Id   StartTime
----     --   ---------
OneDrive 8412 02-12-2026 08:14:22

Actie: Mapnaam ingekort in SharePoint, dubbele sync-koppeling ontkoppeld en OneDrive gereset.
Status: Synchronisatie hervat, 14 bestanden bijgewerkt, geen conflicten.
```

## Veelvoorkomende fouten

- **Zowel Synchroniseren als Snelkoppeling gebruiken**: Dit veroorzaakt conflicten en de melding dat de bibliotheek al gesynchroniseerd is. Verwijder eerst de oude synchronisatie via OneDrive-instellingen onder **Account**.
- **Te lange bestandspaden of verboden tekens**: Windows Verkenner en SharePoint blokkeren synchronisatie bij zeer diepe mapstructuren of tekens zoals `#`, `%`, `*` en `:`.
- **Kanaalnaam gewijzigd zonder mapnaam te controleren**: In oudere teams bleef de onderliggende SharePoint-map soms op de oude naam staan, waardoor gebruikers de map niet direct herkennen.
- **Rechten aanpassen in SharePoint in plaats van Teams**: Voor standaardkanalen beheer je lidmaatschap via Microsoft Teams; handmatige afwijkende rechten op de SharePoint-map veroorzaken onduidelijke toegangsproblemen.

## Controle achteraf

- Open een testdocument vanuit Teams via **Openen in SharePoint** en controleer of wijzigingen binnen enkele seconden zichtbaar zijn in zowel de webbrowser als Windows Verkenner.
- Controleer of het OneDrive-icoon in het systeemvak de status **Uw bestanden zijn gesynchroniseerd** toont zonder rode kruisen of gele waarschuwingen.
---
id: servicedesk-excel-csv-komma-puntkomma-inlezen-nederlands
title: CSV-bestanden met komma of puntkomma correct inlezen in Nederlandse Excel
category: servicedesk
subcategory: Office en kantoorapplicaties
description: Behandelt waarom CSV-bestanden in een Nederlandse Excel-omgeving in één kolom belanden en hoe je scheidingstekens en UTF-8 tekenset goed importeert.
kind: procedure
platform: Windows 11 / Microsoft Excel
difficulty: beginner
tech: [Microsoft Excel, CSV, Power Query, Windows Landinstellingen]
tags: [excel, csv, komma, puntkomma, scheidingsteken, delimiter, utf-8, power query, importeren, nederlands, kolommen, regional settings]
wp: [B1-K3-W1, B1-K3-W2]
related: [servicedesk-teams-kanaal-bestanden-sharepoint-koppeling, servicedesk-sneltoetsen-windows-office-gebruikersinstructie, servicedesk-schermopname-foutmelding-uitvragen-gebruiker, kennisartikel-schrijven-kb]
status: practice
errorcodes: []
source: Microsoft Support Tekst- of CSV-bestanden importeren in Excel | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een gebruiker een CSV-export uit een ERP-, HR- of webapplicatie opent in Excel en alle gegevens in kolom A geplakt staan, of wanneer speciale tekens zoals `é` en `ë` verminkt raken. Met deze werkwijze lees je CSV-bestanden betrouwbaar in zonder de landinstellingen van Windows te verstoren.

## Oorzaak en overzicht van scheidingstekens

In een Nederlandse Windows- en Excel-omgeving is de komma het decimaalteken (`12,50`). Daardoor verwacht Excel bij dubbelklikken op een `.csv`-bestand standaard een puntkomma (`;`) als kolomscheidingsteken. Veel internationale systemen exporteren echter met een komma (`,`).

| Instelling | Nederlands (nl-NL) | Engels (en-US) | Gevolg bij dubbelklikken op CSV |
| --- | --- | --- | --- |
| Decimaalteken | `,` (komma) | `.` (punt) | Bedragen zoals `12.50` worden soms als datum gelezen |
| Lijstscheidingsteken | `;` (puntkomma) | `,` (komma) | Komma-CSV belandt in één kolom in NL-Excel |
| Tekencodering standaard | Windows-1252 (ANSI) | Windows-1252 (ANSI) | UTF-8 zonder BOM toont tekens zoals `Ã©` |
| Voorloopnullen | Automatisch verwijderd | Automatisch verwijderd | Postcode `0123` of medewerker-ID `0045` verliest nullen |

## CSV-bestand vooraf inspecteren en inlezen

Controleer eerst met PowerShell welk scheidingsteken het bestand gebruikt en of er een UTF-8 Byte Order Mark aanwezig is.

```powershell safe
$bestand = "C:\Users\j.devries\Downloads\export-facturen.csv"
Get-Content -Path $bestand -TotalCount 5
$bytes = [System.IO.File]::ReadAllBytes($bestand) | Select-Object -First 3
"Eerste 3 bytes (hex): " + (($bytes | ForEach-Object { "{0:X2}" -f $_ }) -join " ")
```

Zie je `EF BB BF`, dan bevat het bestand een UTF-8 BOM. Ontbreekt die of gebruikt het bestand komma's, laat de gebruiker het bestand dan altijd importeren via Power Query in plaats van dubbelklikken:

1. Open een **lege werkmap** in Microsoft Excel.
2. Ga naar het tabblad **Gegevens** en kies **Uit tekst/CSV** (onder **Gegevens ophalen**).
3. Selecteer het CSV-bestand en klik op **Importeren**.
4. Stel in het voorbeeldvenster **Bestandsoorsprong** in op **65001: Unicode (UTF-8)**.
5. Kies bij **Scheidingsteken** het juiste teken (**Komma** of **Puntkomma**) en controleer of de kolommen netjes gescheiden zijn.
6. Klik op **Gegevens transformeren** als voorloopnullen behouden moeten blijven (zet die kolom op gegevenstype **Tekst**) of als punt-decimalen via **Met landinstelling** (`Engels (Verenigde Staten)`) moeten worden omgerekend.
7. Klik op **Sluiten en laden** om de tabel op het werkblad te plaatsen.

> [!VERIFIEER] In oudere Excel-versies of wanneer Power Query via beleid is beperkt, heet de optie mogelijk **Gegevens** gevolgd door **Externe gegevens ophalen** en **Uit tekst**. De exacte knopnamen kunnen per Microsoft 365-kanaal licht afwijken.

## Voorbeeld

Een financieel medewerker op `PC-FIN-12.contoso.local` ontvangt een leveranciersbestand `export-facturen.csv` waarin alles in kolom A staat.

```text output
Werkplek: PC-FIN-12.contoso.local
Bestand: C:\Users\m.klein\Downloads\export-facturen.csv

FactuurNr,Klantnaam,Postcode,Bedrag
001042,Café De Brug,1012AB,145.50
001043,Büro Nord BV,3511CE,890.00
Eerste 3 bytes (hex): 46 61 63

Diagnose: Komma als scheidingsteken, UTF-8 zonder BOM, punt als decimaalteken en voorloopnullen in FactuurNr.
Oplossing: Geimporteerd via Gegevens -> Uit tekst/CSV (65001 UTF-8, Komma).
Kolom FactuurNr gezet op Tekst; kolom Bedrag geconverteerd met landinstelling en-US.
Resultaat: 4 kolommen correct geladen, 001042 behouden, bedrag weergegeven als 145,50.
```

## Veelvoorkomende fouten

- **Dubbelklikken op het CSV-bestand in Verkenner**: Excel gebruikt dan de lokale Windows-standaard zonder te vragen naar codering of scheidingsteken.
- **Landinstellingen van Windows permanent wijzigen**: Het aanpassen van het decimaalteken in het Configuratiescherm breekt vaak bestaande Excel-macro's, boekhoudkoppelingen en andere CSV-exports.
- **Automatische gegevenstypedetectie negeren**: Excel zet kolommen zoals `00412` om naar `412` en teksten zoals `1-4` naar een datum als je niet eerst op **Gegevens transformeren** klikt.
- **Opslaan als standaard CSV na bewerking**: Als de gebruiker het bestand daarna weer als `CSV (gescheiden door lijstscheidingsteken)` opslaat, schrijft NL-Excel weer puntkomma's terug terwijl het doelsysteem mogelijk komma's verwacht.

## Controle achteraf

- Controleer of alle kopteksten in afzonderlijke kolommen staan en het totaal aantal rijen overeenkomt met het bronbestand.
- Controleer minimaal één veld met accenten (zoals `é` of `ü`), één veld met voorloopnullen en een `SOM`-berekening op een bedragkolom om te verifiëren dat getallen echt als getal zijn ingelezen.
---
id: servicedesk-pdf-digitaal-ondertekenen-certificaat-hulp
title: PDF digitaal ondertekenen met certificaat ondersteunen op de servicedesk
category: servicedesk
subcategory: Documentbeheer en beveiliging
description: Geeft servicedeskmedewerkers een stappenplan om gebruikers te helpen bij het digitaal ondertekenen van PDF-bestanden met een X.509-certificaat en het oplossen van validatiefouten.
kind: procedure
platform: Windows 11 / Adobe Acrobat Reader
difficulty: gemiddeld
tech: [Adobe Acrobat Reader, X.509-certificaten, PKI, Windows Certificaatarchief]
tags: [pdf, digitaal ondertekenen, certificaat, handtekening, pki, adobe acrobat, x509, vertrouwensketen, timestamp, smartcard, digital signature, certificate]
wp: [B1-K3-W1, B1-K3-W2]
related: [servicedesk-teams-kanaal-bestanden-sharepoint-koppeling, servicedesk-schermopname-foutmelding-uitvragen-gebruiker, aanmelden-domeinverbinding-diagnosepad, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Adobe Help Center Handtekeningen op basis van certificaten | https://helpx.adobe.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit stappenplan wanneer een gebruiker een contract, opdrachtbevestiging of beleidsdocument cryptografisch wil ondertekenen in Adobe Acrobat Reader, of wanneer een ontvangen PDF de melding **Geldigheid van handtekening onbekend** toont.

## Soorten PDF-handtekeningen

Op de servicedesk wordt een gescande krabbel vaak verward met een echte digitale handtekening op basis van een certificaat. Gebruik deze tabel om snel te bepalen wat de gebruiker nodig heeft.

| Type handtekening | Techniek | Controle op wijzigingen achteraf | Typisch gebruik |
| --- | --- | --- | --- |
| Invullen en ondertekenen | Visuele afbeelding of getypte naam | Nee | Interne formulieren zonder bewijswaarde |
| Zelfondertekende digitale ID | Lokaal aangemaakt `.pfx`-certificaat | Ja, maar geen vertrouwde uitgever | Interne testen of kleine teams |
| Organisatie-PKI certificaat | X.509-certificaat van interne CA | Ja, vertrouwd binnen het domein | Interne goedkeuringen binnen `contoso.local` |
| Gekwalificeerd certificaat (eIDAS) | Smartcard, USB-token of cloud-ondertekening | Ja, extern juridisch controleerbaar | Officiële contracten en overheidsstukken |

## Certificaat controleren en PDF ondertekenen

Controleer eerst of het gebruikerscertificaat aanwezig, geldig en voorzien van een privésleutel is in het Windows-certificaatarchief van de ingelogde gebruiker.

```powershell safe
Get-ChildItem -Path Cert:\CurrentUser\My |
    Select-Object Subject, Issuer, NotBefore, NotAfter, HasPrivateKey, Thumbprint |
    Format-Table -AutoSize
```

Begeleid de gebruiker daarna stap voor stap in Adobe Acrobat Reader:

1. Open de PDF in **Adobe Acrobat Reader** (niet in de webbrowser, want browserviewers ondersteunen certificaatondertekening meestal niet volledig).
2. Kies **Alle gereedschappen** en selecteer **Een certificaat gebruiken**.
3. Klik op **Digitaal ondertekenen** en sleep een kader op de gewenste plek in het document.
4. Selecteer de juiste digitale ID (uit Windows-certificaatarchief, smartcard of `.pfx`-bestand) en klik op **Doorgaan**.
5. Vink indien gewenst **Document vergrendelen na ondertekening** aan als niemand daarna nog iets mag wijzigen, vul eventueel de pincode of het wachtwoord in en klik op **Ondertekenen**.
6. Sla het bestand op onder een duidelijke nieuwe naam, bijvoorbeeld `Contract_2026_ondertekend.pdf`.

> [!VERIFIEER] In Adobe Acrobat Reader kunnen menunamen verschillen tussen de klassieke weergave (**Gereedschappen** gevolgd door **Certificaten**) en de nieuwe Acrobat-interface (**Alle gereedschappen** gevolgd door **Een certificaat gebruiken**). Controleer bij externe certificaten of automatische updates van de Adobe Approved Trust List (AATL) en EU Trusted List (EUTL) via het bedrijfsnetwerk zijn toegestaan.

## Voorbeeld

Een juridisch medewerker op `PC-JUR-02.contoso.local` kan een PDF niet ondertekenen omdat het juiste certificaat niet zichtbaar lijkt.

```text output
Werkplek: PC-JUR-02.contoso.local
Gebruiker: m.bakker@contoso.local

Subject                               Issuer                      NotBefore  NotAfter   HasPrivateKey Thumbprint
-------                               ------                      ---------  --------   ------------- ----------
CN=m.bakker@contoso.local             CN=Contoso-Issuing-CA       10-01-2025 10-01-2026          True 9A4F2C...18E1
CN=m.bakker@contoso.local             CN=Contoso-Issuing-CA       05-01-2026 05-01-2027          True 4C81B0...7D22

Diagnose: Gebruiker opende PDF in Microsoft Edge in plaats van Adobe Acrobat Reader en selecteerde eerder het verlopen certificaat uit 2025.
Actie: PDF geopend in Adobe Acrobat Reader, geldig certificaat (geldig t/m 05-01-2027) gekozen en document opgeslagen als Overeenkomst_Contoso_signed.pdf.
Status: Handtekeningpaneel toont "Ondertekend en alle handtekeningen zijn geldig".
```

## Veelvoorkomende fouten

- **Verkeerde tool gebruikt**: De gebruiker kiest **Invullen en ondertekenen** in plaats van **Een certificaat gebruiken**, waardoor er geen cryptografische validatie plaatsvindt.
- **Gele waarschuwing Geldigheid onbekend**: De ontvanger vertrouwt de root-CA of tussenliggende CA niet. Bij een interne CA moet het rootcertificaat via GPO zijn uitgerold; bij externe ontvangers is een AATL- of eIDAS-certificaat nodig.
- **PDF opnieuw afdrukken naar PDF na ondertekening**: Via **Afdrukken naar Microsoft Print to PDF** wordt de cryptografische handtekening weggegooid en blijft alleen een niet-verifieerbare afbeelding over.
- **Verlopen certificaat of smartcard-driver niet geladen**: Controleer met PowerShell de verloopdatum (`NotAfter`) en controleer bij een USB-token of smartcard of de middleware-service draait.

## Controle achteraf

- Sluit de ondertekende PDF en open het bestand opnieuw in Adobe Acrobat Reader.
- Open links of bovenin het **Handtekeningpaneel** en controleer of er een groen vinkje staat bij de ondertekenaar, dat het document na ondertekening niet is gewijzigd en dat de certificaatketen en tijdstempel geldig zijn.
---
id: servicedesk-sneltoetsen-windows-office-gebruikersinstructie
title: Praktische sneltoetsen in Windows en Microsoft Office voor gebruikersinstructie
category: servicedesk
subcategory: Gebruikersinstructie en werkplek
description: Biedt een overzichtelijke naslag met de belangrijkste Windows- en Microsoft Office-sneltoetsen die je tijdens servicedeskondersteuning en werkplekinstructies gebruikt.
kind: reference
platform: Windows 11 / Microsoft 365
difficulty: beginner
tech: [Windows 11, Microsoft Word, Microsoft Excel, Microsoft Outlook]
tags: [sneltoetsen, shortcuts, windows, office, toetsenbord, gebruikersinstructie, toegankelijkheid, productiviteit, outlook, excel, word, klembord]
wp: [B1-K3-W2, B1-K3-W1]
related: [servicedesk-schermopname-foutmelding-uitvragen-gebruiker, servicedesk-excel-csv-komma-puntkomma-inlezen-nederlands, servicedesk-teams-kanaal-bestanden-sharepoint-koppeling, kennisartikel-schrijven-kb]
status: general
errorcodes: []
source: Microsoft Support Sneltoetsen in Windows en Microsoft 365 | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze naslag tijdens telefonische ondersteuning, werkplekbezoeken of korte gebruikersinstructies in een melding. Met een paar goed gekozen sneltoetsen help je gebruikers sneller werken, veiliger hun scherm vergrendelen en foutmeldingen direct vastleggen.

## Belangrijkste Windows- en Office-sneltoetsen

| Toetscombinatie | Omgeving | Werking | Praktisch gebruik op de servicedesk |
| --- | --- | --- | --- |
| `Win + L` | Windows | Vergrendelt direct het scherm | Verplichte security-gewoonte bij verlaten werkplek |
| `Win + Shift + S` | Windows | Opent Knipprogramma voor schermselectie | Snel een foutmelding laten opsturen in een ticket |
| `Win + V` | Windows | Opent klembordgeschiedenis | Handig bij herhaaldelijk kopiëren en plakken |
| `Win + P` | Windows | Schakelt beeldschermprojectie (Uitbreiden/Dupliceren) | Snel oplossen van zwart tweede scherm of beamer |
| `Ctrl + Shift + Esc` | Windows | Opent direct Taakbeheer | Vastgelopen applicatie stoppen zonder herstart |
| `Alt + Tab` | Windows | Wisselt tussen geopende vensters | Verdwenen dialoogvenster of inlogscherm terughalen |
| `Ctrl + Shift + V` | Windows / Office | Plakken zonder opmaak (platte tekst) | Voorkomt kapotte lettertypes in e-mail of Word |
| `F2` | Windows / Excel | Bestand hernoemen of actieve cel bewerken | Sneller aanpassen zonder dubbele muisklik |
| `Ctrl + Z` / `Ctrl + Y` | Windows / Office | Ongedaan maken / Opnieuw uitvoeren | Direct herstellen van per ongeluk gewiste tekst of bestanden |
| `Alt + Enter` | Excel | Nieuwe regel binnen dezelfde cel | Netjes opmaken van adressen of notities in Excel |

## Sjabloon voor gebruikersinstructie in een ticket

Wanneer je een gebruiker na het oplossen van een melding een paar handige toetscombinaties meegeeft, houd het overzicht dan kort en beperk het tot maximaal vijf combinaties die passen bij de vraag.

```text safe
Onderwerp: Korte instructie sneltoetsen voor uw werkplek

Beste [Naam gebruiker],

Zoals zojuist besproken stuur ik u de afgesproken sneltoetsen nog even op een rij:

1. Scherm vergrendelen bij het verlaten van uw werkplek: Win + L
2. Een uitsnede maken van een foutmelding: Win + Shift + S
3. Tekst plakken zonder vreemde opmaak: Ctrl + Shift + V
4. Schakelen tussen tweede scherm en laptopscherm: Win + P

Tip: Werkt een functietoets zoals F2 niet direct op uw laptop? Houd dan gelijktijdig de Fn-toets linksonder ingedrukt of controleer of Fn-Lock actief is.

Met vriendelijke groet,
IT Servicedesk Contoso
```

Controleer bij problemen met vreemde tekens of niet-werkende sneltoetsen op afstand welke toetsenbordindelingen zijn geladen.

```powershell safe
Get-WinUserLanguageList | Select-Object LanguageTag, InputMethodTips
```

> [!VERIFIEER] Sommige sneltoetsen in Microsoft Word, Excel en Outlook verschillen tussen de Nederlandse en Engelse weergavetaal van Office (bijvoorbeeld zoeken, opslaan of vetgedrukt). Controleer daarom altijd welke Office-taal op de werkplek is ingesteld voordat je tekstbewerkingscombinaties doorgeeft.

## Voorbeeld

Een medewerker op `WS-ADM-09.contoso.local` belt omdat een aangesloten tweede monitor geen beeld geeft en tekst uit een website steeds in het verkeerde lettertype in Outlook belandt.

```text output
Ticket: I2612-0118
Werkplek: WS-ADM-09.contoso.local
Gebruiker: p.janssen@contoso.local

Uitgevoerde ondersteuning:
- Via Win + P beeldschermmodus gezet van "Alleen pc-scherm" naar "Uitbreiden".
- In Outlook voorgedaan hoe tekst zonder opmaak wordt geplakt via Ctrl + Shift + V.
- Taal- en toetsenbordcontrole uitgevoerd:
  LanguageTag : nl-NL
  InputMethodTips : {0413:00020409}  (Nederlands met VS-Internationaal)

Resultaat: Tweede monitor werkt direct, gebruiker heeft beide sneltoetsen zelf getest en opgeslagen.
```

## Veelvoorkomende fouten

- **Fn-Lock actief op laptops**: Gebruikers drukken op `F2` of `Alt + F4`, maar wijzigen in plaats daarvan het volume of de schermhelderheid omdat mediatoetsen primair staan.
- **Per ongeluk wisselen van toetsenbordindeling**: Via `Win + Spatie` of `Ctrl + Shift` schakelen gebruikers ongemerkt tussen `VS-Internationaal` en `Nederlands`, waardoor symbolen zoals `@` en `:` op een andere toets zitten.
- **Klembordgeschiedenis nog niet ingeschakeld**: Bij het eerste gebruik van `Win + V` moet de gebruiker de functie eerst aanzetten, tenzij deze via Intune of GPO is uitgeschakeld om datalekken te voorkomen.
- **Te veel sneltoetsen tegelijk uitleggen**: Een lijst van twintig combinaties wordt zelden onthouden; stem de instructie af op de concrete handeling uit het incident.

## Controle achteraf

- Laat de gebruiker elke uitgelegde sneltoets één keer zelf uitvoeren terwijl je meekijkt of aan de lijn blijft.
- Controleer rechtsonder op de taakbalk dat de gewenste toetsenbordindeling actief is (meestal `NLD / VS-Internationaal` in Nederlandse kantooromgevingen).
---
id: servicedesk-schermopname-foutmelding-uitvragen-gebruiker
title: Schermopname en foutmelding gestructureerd uitvragen bij een gebruiker
category: servicedesk
subcategory: Incidentanalyse en communicatie
description: Beschrijft hoe je als servicedeskmedewerker gericht foutmeldingen, tijdstippen en schermopnamen uitvraagt zodat eerste- en tweedelijnsdiagnose direct kan starten.
kind: template
platform: Windows 11 / Platformonafhankelijk
difficulty: beginner
tech: [Windows Knipprogramma, TOPdesk, Remote Support, Incidentmanagement]
tags: [schermopname, screenshot, foutmelding, uitvragen, intake, knipprogramma, snipping tool, incident, escalatie, communicatie, topdesk, diagnose]
wp: [B1-K3-W1, B1-K3-W2]
related: [servicedesk-sneltoetsen-windows-office-gebruikersinstructie, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, sla-kpi-afspraken]
status: practice
errorcodes: []
source: Microsoft Support Knipprogramma gebruiken voor schermopnamen | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze richtlijn en sjablonen wanneer een gebruiker een vage melding instuurt zoals "het systeem werkt niet" of "ik krijg een foutmelding". Door in één keer de juiste vragen en een bruikbare schermopname uit te vragen, voorkom je eindeloos heen-en-weer mailen en kun je een ticket direct oplossen of compleet escaleren naar de tweedelijn.

## Welke gegevens je altijd uitvraagt

| Gegeven | Waarom dit nodig is | Concrete vraag aan de gebruiker |
| --- | --- | --- |
| Exacte foutmelding en foutcode | Nodig voor logonderzoek en foutcode-opzoeking | Kunt u de volledige tekst of een scherpe uitsnede van de melding sturen? |
| Tijdstip en frequentie | Maakt correleren in server- of firewalllogs mogelijk | Hoe laat trad de fout op en gebeurt het elke keer of soms? |
| Reproductiestappen | Helpt de storing gericht na te bootsen | Welke stappen voerde u precies uit vlak voor de melding verscheen? |
| Scope en impact | Bepaalt prioriteit en of het een individueel of breed incident is | Hebben collega's op dezelfde afdeling of locatie hier ook last van? |
| Werkplek en netwerk | Onderscheidt kantoornetwerk, thuiswerk-VPN en werkplekprobleem | Werkt u op kantoor of thuis via VPN, en wat is uw pc-naam? |
| Privacy en context | Voorkomt AVG-incidenten maar behoudt bruikbare schermcontext | Maak een uitsnede van het hele foutvenster met URL-balk, maar zonder klantgegevens of wachtwoorden. |

## Uitvraagsjabloon voor e-mail of TOPdesk

Gebruik onderstaand sjabloon om alle benodigde gegevens in één vriendelijke reactie uit te vragen.

```text safe
Beste [Naam gebruiker],

Bedankt voor uw melding. Om dit zo snel mogelijk voor u te onderzoeken, ontvangen wij graag nog de volgende aanvullende gegevens:

1. Een schermopname van de volledige foutmelding (inclusief de adresbalk of programmanaam, maar zonder vertrouwelijke gegevens).
   - Tip: druk op Win + Shift + S, sleep een kader om het venster en plak de afbeelding met Ctrl + V in uw antwoord.
2. Het exacte tijdstip waarop de melding voor het laatst optrad.
3. Welke handeling u uitvoerde vlak voordat de fout verscheen.
4. Of u op kantoor werkt of thuis via VPN, en of collega's hetzelfde probleem ervaren.

Zodra wij deze informatie hebben, pakken wij uw melding direct verder op.

Met vriendelijke groet,
IT Servicedesk Contoso
```

Als je de gebruiker telefonisch vraagt om het werkpleknummer en IP-adres op te lezen voor het ticket, kan deze één kort commando uitvoeren in de Opdrachtprompt (`cmd`).

```cmd safe
hostname && ipconfig | findstr /I "IPv4"
```

> [!VERIFIEER] In Windows 11 biedt het **Knipprogramma** naast afbeeldingen ook een schermopnamefunctie voor video, terwijl het oudere hulpprogramma **Stappenbeschrijving** (`psr.exe`) door Microsoft wordt uitgefaseerd. Controleer bovendien het interne AVG- en informatiebeveiligingsbeleid over het bewaren of anonimiseren van bijlagen in TOPdesk.

## Voorbeeld

Een medewerker van Financiën meldt per e-mail dat de factuurapplicatie "er steeds uitklapt". Na toepassing van het uitvraagsjabloon wordt het ticket als volgt vastgelegd voor escalatie naar de tweedelijn.

```text output
Ticketnummer: I2612-0142
Melder: s.vermeer@contoso.local
Werkplek: LT-FIN-19.contoso.local (IPv4: 10.20.10.55, locatie: kantoor VLAN 20)
Doelsysteem: https://facturen.contoso.local (backend: SRV-APP-02.contoso.local)

Tijdstip storing: 02-12-2026 om 10:14 CET (reproduceerbaar bij elke poging)
Scope: 3 collega's op afdeling Financiën ervaren dezelfde fout.
Reproductiestappen:
1. Inloggen op facturen.contoso.local via Microsoft Edge.
2. Openen van menu "Batch goedkeuren" en klikken op "Exporteer naar PDF".
3. Na 5 seconden verschijnt foutmelding: "HTTP 502 Bad Gateway - Upstream timeout (Ref: GW-4419)".

Bijlage: foutmelding_facturen_1014.png (uitsnede met adresbalk en foutcode, geen persoonsgegevens zichtbaar).
Status: Compleet voor overdracht naar 2e lijn Applicatiebeheer.
```

## Veelvoorkomende fouten

- **Alleen vragen om een samenvatting in eigen woorden**: Gebruikers parafraseren foutmeldingen vaak ("iets met netwerk"), waardoor cruciale foutcodes of referentienummers ontbreken.
- **Ongefilterde volledige schermopnames opslaan in het ticket**: Op een tweede scherm of in geopende e-mails staan soms BSN-nummers, salarisgegevens of wachtwoorden die niet in een ticket thuishoren.
- **Te krap bijgesneden foutmeldingen accepteren**: Een klein pop-upje zonder applicatietitel, adresbalk of tijdstip maakt het lastig om te zien in welke omgeving de fout optrad.
- **Geen impact of werkplekgegevens vastleggen**: Zonder computernaam, netwerklocatie (kantoor of VPN) en aantal getroffen gebruikers kan de tweedelijn niet gericht in logs zoeken.

## Controle achteraf

- Controleer voor je het ticket overdraagt of de exacte fouttekst, het tijdstip, de werkpleknaam, de reproductiestappen en de impact volledig in het actieveld staan.
- Open de bijgevoegde schermopname kort om te verifiëren dat de tekst scherp leesbaar is en geen vertrouwelijke persoons- of inloggegevens bevat.
