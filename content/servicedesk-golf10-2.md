---
id: sd-outlook-verzonden-items-gedeelde-mailbox
title: Verzonden e-mails vanuit een gedeelde mailbox komen in eigen map in plaats van gedeelde map
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Zorg dat e-mails die namens of als een gedeelde mailbox worden verzonden automatisch ook in de map Verzonden items van de gedeelde mailbox verschijnen.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Microsoft 365]
tags: [Outlook, gedeelde mailbox, shared mailbox, verzonden items, Sent Items, Send As, Send on Behalf, Exchange Online, servicedesk, e-mail]
wp: [B1-K1-W2, B1-K1-W3]
related: [outlook-gedeelde-mailbox-diagnose, email-outlook-problemen-diagnosepad, sd-outlook-cache-modus-versus-online, sd-outlook-distributielijst-vs-m365-groep-verschil]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een medewerker een e-mail verstuurt vanuit een gedeelde mailbox (zoals `info@bedrijf.nl` of `receptie@bedrijf.nl`), belandt de verzonden e-mail standaard alleen in de eigen map `Verzonden items` van die medewerker. Collega's kunnen daardoor niet zien of een klant al antwoord heeft gekregen. Met dit artikel stel je dit centraal op de mailserver goed in en voorkom je dubbele kopieën.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Verzonden mail staat wel in eigen `Verzonden items`, niet in de gedeelde mailbox | `MessageCopyForSentAsEnabled` of `MessageCopyForSendOnBehalfEnabled` staat uit in Exchange Online | Schakel de instelling in via het Microsoft 365-beheercentrum of Exchange Online PowerShell |
| Gebruiker krijgt foutmelding bij verzenden vanuit gedeelde mailbox | Ontbrekende machtiging `Verzenden als` (*Send As*) of `Verzenden namens` (*Send on Behalf*) | Controleer de mailboxmachtigingen voordat je de kopieerinstelling wijzigt |
| Verzonden e-mail verschijnt twee keer in de gedeelde map `Verzonden items` | Zowel de serverinstelling als de lokale Outlook-registerwaarde `DelegateSentItemsStyle` is actief | Schakel de lokale registerinstelling uit en gebruik alleen de serverinstelling |
| Instelling is aangepast maar werkt nog niet voor nieuwe berichten | Exchange-wijziging is nog niet gerepliceerd of Outlook-cache moet bijwerken | Wacht 15 tot 60 minuten en test eerst via Outlook op het web (OWA) |

## Stappenplan

De beste aanpak is de serverinstelling in Exchange Online inschakelen. Deze werkt namelijk direct voor Klassieke Outlook, Nieuwe Outlook, Outlook op het web en mobiele apps.

1. Controleer welk verzendrecht de gebruiker heeft op de gedeelde mailbox: `Verzenden als` (*Send As*) of `Verzenden namens` (*Send on Behalf*).
2. Open het **Microsoft 365-beheercentrum** (*admin.microsoft.com*), ga naar **Teams en groepen > Gedeelde postvakken** en klik op de betreffende gedeelde mailbox.
3. Klik onder **Verzonden items** op **Bewerken** en vink beide opties aan:
   - **Items kopiëren die zijn verzonden als dit postvak**
   - **Items kopiëren die zijn verzonden namens dit postvak**
4. Sla de wijzigingen op. Heb je Exchange Online PowerShell beschikbaar (of zet je het ticket door naar de 2e lijn), controleer en wijzig de instelling dan met onderstaande commando's:

```powershell safe
# Huidige status controleren voor de gedeelde mailbox
Get-Mailbox -Identity "info@bedrijf.nl" |
    Format-List DisplayName, MessageCopyForSentAsEnabled, MessageCopyForSendOnBehalfEnabled

# Kopie naar gedeelde Verzonden items inschakelen voor Send As en Send on Behalf
Set-Mailbox -Identity "info@bedrijf.nl" `
    -MessageCopyForSentAsEnabled $true `
    -MessageCopyForSendOnBehalfEnabled $true
```

5. Laat de gebruiker na ongeveer 15 minuten een testmail verzenden vanuit het gedeelde adres (met het veld `Van` ingesteld op de gedeelde mailbox) en controleer of het bericht zowel in de eigen map `Verzonden items` als in die van de gedeelde mailbox verschijnt.

## Voorbeeld

```text output
Melding          : M2612-0318
Aanmelder        : L. Vermeer (Klantenservice)
Probleem         : Antwoorden verstuurd vanaf klantenservice@bedrijf.nl zijn niet zichtbaar voor collega's.

Controle Exchange Online:
DisplayName                        : Klantenservice
MessageCopyForSentAsEnabled        : False
MessageCopyForSendOnBehalfEnabled  : False

Actie:
- Beide kopieeropties ingeschakeld via Microsoft 365-beheercentrum (Gedeelde postvakken > Verzonden items).
- Testmail verzonden via OWA en Klassieke Outlook met Van-adres klantenservice@bedrijf.nl.
- Resultaat: testmail direct zichtbaar in Verzonden items van zowel L. Vermeer als Klantenservice.
```

## Veelvoorkomende fouten

- **Lokaal register aanpassen in plaats van Exchange Online**: de oude registerwaarde `DelegateSentItemsStyle` werkt alleen in Klassieke Outlook met cachemodus, niet in OWA of Nieuwe Outlook, en veroorzaakt dubbele mails zodra de serverinstelling ook aan staat.
- **Alleen `Send As` inschakelen**: als sommige collega's `Send on Behalf` gebruiken, blijven hun verzonden mails alsnog uit de gedeelde map weg. Schakel daarom beide opties in.
- **Verwachten dat oude mails met terugwerkende kracht verplaatsen**: de instelling geldt alleen voor nieuw verzonden berichten. Oude berichten moet de gebruiker handmatig slepen naar de gedeelde map.
- **Verkeerde `Van`-keuze door de gebruiker**: als de gebruiker per ongeluk met het eigen e-mailadres antwoordt in plaats van het gedeelde adres, wordt de mail nooit naar de gedeelde map gekopieerd.

## Controle achteraf

Controleer samen met de gebruiker (en bij voorkeur één collega met toegang tot dezelfde gedeelde mailbox) of een nieuw verzonden testbericht bij beiden zichtbaar is in de map `Verzonden items` van de gedeelde mailbox. Noteer in het ticket voor welke gedeelde mailbox de instelling is gewijzigd en of `Send As` en `Send on Behalf` beide zijn geactiveerd.

---
id: sd-outlook-cache-modus-versus-online
title: Outlook Cached Exchange Mode versus Online-modus: wanneer schakelen en impact op prestaties
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Bepaal wanneer je Outlook in Exchange-cachemodus of Online-modus gebruikt en los traagheid, volle OST-bestanden en synchronisatieverschillen op.
kind: concept
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Windows 11]
tags: [Outlook, Cached Exchange Mode, cachemodus, Online-modus, OST, prestaties, gedeelde mailbox, RDS, synchronisatie, servicedesk]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-outlook-ost-bestand-corrupt-opnieuw-opbouwen, servicedesk-outlook-zoekindex-herbouwen-diagnosepad, sd-outlook-nieuw-profiel-aanmaken-configuratiescherm, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klassieke Outlook kan op twee manieren met Exchange Online werken: in **Exchange-cachemodus** (*Cached Exchange Mode*) met een lokaal `.ost`-bestand, of in **Online-modus** waarbij elk bericht direct vanaf de server wordt opgehaald. Op de servicedesk helpt kennis van beide standen bij het oplossen van trage werkplekken, grote OST-bestanden en klachten dat nieuwe e-mails vertraagd binnenkomen.

## Vergelijking van beide standen

| Kenmerk | Exchange-cachemodus (standaard) | Online-modus |
| --- | --- | --- |
| Lokale opslag | Slaat een kopie van de mailbox op in een `.ost`-bestand | Geen lokaal `.ost`-bestand; leest direct van Exchange |
| Werken zonder internet | Ja, gecachete mail en agenda blijven leesbaar | Nee, zonder netwerk werkt Outlook niet |
| Snelheid in het dagelijks gebruik | Snel bij wisselen van mappen en openen van berichten | Merkbaar trager bij hogere netwerklatentie (bijv. thuiswerken/VPN) |
| Zoeken in e-mail | Gebruikt lokale Windows Search-index en serverzoekfunctie | Zoekt altijd direct op de Exchange-server |
| Geschikt voor RDS / VDI / Citrix | Alleen met schuifregelaar op korte periode (bijv. 1-3 maanden) of FSLogix | Vaak gebruikt op gedeelde sessieservers zonder profielcache |
| Risico op storingen | OST kan beschadigen of richting de 50 GB-limiet groeien | Geen OST-corruptie, maar direct gevoelig voor netwerkonderbrekingen |

## Stappenplan

Gebruik deze controle om te bepalen of een wijziging in de cachemodus nodig is en voer die veilig uit:

1. Controleer eerst de huidige grootte van de lokale OST-bestanden via PowerShell:

```powershell safe
Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Outlook\*.ost" -ErrorAction SilentlyContinue |
    Select-Object Name,
        @{Name = "GrootteGB"; Expression = { [math]::Round($_.Length / 1GB, 2) } },
        LastWriteTime
```

2. Beoordeel het resultaat:
   - **OST groter dan 35 GB** of gebruiker heeft veel gedeelde mailboxen: verklein de cacheperiode (bijvoorbeeld naar **1 jaar** of **6 maanden**) of schakel het cachen van gedeelde mappen uit.
   - **Werkplek is een laptop / thuiswerker**: laat Exchange-cachemodus aan staan; Online-modus maakt Outlook over internet vaak onwerkbaar traag.
   - **Tijdelijke test bij synchronisatieklacht**: vergelijk eerst met Outlook op het web (OWA) om te zien of het probleem lokaal in het OST-bestand zit.
3. Open in Klassieke Outlook **Bestand > Accountinstellingen > Accountinstellingen**.
4. Dubbelklik op het Microsoft 365-account en controleer het vinkje **Exchange-cachemodus gebruiken** en de schuifregelaar **E-mail offline bewaren**.
5. Klik op **Meer instellingen > tabblad Geavanceerd** om indien nodig **Gedeelde mappen downloaden** uit te vinken. Dit voorkomt dat grote gedeelde mailboxen het eigen OST-bestand opblazen.
6. Klik op **OK**, **Volgende**, **Voltooien** en herstart Outlook volledig.

## Voorbeeld

```text output
Melding          : M2612-0344
Aanmelder        : P. Janssen (Inkoop)
Klacht           : Outlook loopt meerdere keren per dag vast en geeft melding dat het gegevensbestand vol is.

Meting via PowerShell:
Name                            GrootteGB LastWriteTime
----                            --------- -------------
p.janssen@bedrijf.nl.ost            48,92 09-12-2026 09:14:22

Oorzaak:
- Schuifregelaar stond op 'Alles' en gebruiker had 4 grote gedeelde mailboxen in cache staan.

Oplossing:
- Cacheperiode teruggezet naar '1 jaar' en 'Gedeelde mappen downloaden' uitgeschakeld.
- Oud OST-bestand hernoemd en Outlook opnieuw laten synchroniseren.
- Nieuwe OST-grootte na synchronisatie: 9,4 GB; Outlook reageert weer vlot.
```

## Veelvoorkomende fouten

- **Cachemodus standaard uitzetten bij elke Outlook-klacht**: op laptops en thuiswerkplekken veroorzaakt Online-modus juist bevriezingen, lange wachttijden en klachten tijdens reizen of zwakke wifi.
- **Vergeten dat oudere mails nog steeds vindbaar zijn**: bij een schuifregelaar op 1 jaar verdwijnen oudere mails niet; onderaan de mappenlijst staat een link om meer items van de Exchange-server te laden.
- **Gedeelde mappen laten meecachen bij zware mailboxen**: één gedeelde mailbox van 30 GB kan het lokale OST-bestand van elke medewerker over de 50 GB-grens duwen.
- **Outlook niet herstarten na aanpassing**: wijzigingen in cache-instellingen worden pas actief nadat Outlook volledig is afgesloten en opnieuw gestart.

## Controle achteraf

Controleer na het herstarten van Outlook rechtsonder in de statusbalk of de status **Verbonden met: Microsoft Exchange** en **Alle mappen zijn bijgewerkt** (bij cachemodus) of **Online met: Microsoft Exchange** (bij Online-modus) toont. Test samen met de gebruiker het openen van recente e-mails, het zoeken naar een oud bericht en het openen van eventuele gedeelde mailboxen.

---
id: sd-outlook-nieuw-profiel-aanmaken-configuratiescherm
title: Nieuw Outlook-profiel aanmaken zonder dataverlies bij aanhoudende synchronisatiefouten
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Maak een schoon Outlook-profiel aan naast het bestaande profiel zodat synchronisatiefouten verdwijnen zonder lokale gegevens te verliezen.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Windows 11]
tags: [Outlook, profiel, nieuw profiel, Configuratiescherm, Mail, OST, PST, handtekeningen, synchronisatie, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-outlook-ost-bestand-corrupt-opnieuw-opbouwen, sd-outlook-verzend-ontvang-fout-0x8004010f, sd-outlook-cache-modus-versus-online, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Klassieke Outlook blijft crashen, fouten geeft bij verzenden/ontvangen of niet meer wil synchroniseren ondanks een herstart of herstel van het OST-bestand, is het Outlook-profiel vaak beschadigd. Door een **nieuw profiel naast het oude profiel** aan te maken, verhelp je de storing veilig zonder risico op dataverlies.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Outlook blijft hangen op `Profiel laden` | Beschadigde profielverwijzing of vastgelopen invoegtoepassing | Test eerst `outlook.exe /safe`; maak bij aanhoudend probleem een nieuw profiel aan |
| Fout `0x8004010F` of profiel kan gegevensbestand niet openen | Kapotte koppeling naar OST/PST in het profiel | Maak een nieuw profiel aan en koppel eventuele lokale PST-bestanden opnieuw |
| Handmatig toegevoegde gedeelde mailboxen of agenda's werken niet meer | Profielcache of autodiscover-verwijzing is vervuild | Nieuw profiel opbouwen via Configuratiescherm (Mail) |
| Gebruiker is bang e-mails of archieven kwijt te raken | Onzekerheid over verschil tussen Exchange-mail en lokale PST-bestanden | Inventariseer eerst alle gekoppelde PST-bestanden en laat het oude profiel staan |

## Stappenplan

1. Sluit Klassieke Outlook volledig af en controleer in Taakbeheer dat `OUTLOOK.EXE` niet meer draait.
2. Inventariseer vooraf of de gebruiker lokale gegevens heeft die niet op de Exchange-server staan (zoals `.pst`-archieven en lokale handtekeningen). Noteer de paden met PowerShell:

```powershell safe
# Controleer of Outlook is afgesloten
Get-Process -Name OUTLOOK -ErrorAction SilentlyContinue

# Zoek lokale PST-bestanden in standaardmappen en controleer handtekeningenmap
Get-ChildItem -Path "$env:USERPROFILE\Documents\Outlook-bestanden", "$env:LOCALAPPDATA\Microsoft\Outlook" -Filter *.pst -ErrorAction SilentlyContinue |
    Select-Object FullName, LastWriteTime

Get-ChildItem -Path "$env:APPDATA\Microsoft\Signatures" -ErrorAction SilentlyContinue |
    Select-Object Name, LastWriteTime
```

3. Open het dialoogvenster voor Outlook-profielen:
   - Druk op `Win + R`, typ `outlook.exe /manageprofiles` en druk op **Enter** (of open **Configuratiescherm > Mail (Microsoft Outlook)**).
4. Klik op **Profielen weergeven**. Verwijder het oude profiel **niet**!
5. Klik op **Toevoegen**, geef een duidelijke naam op (bijvoorbeeld `Outlook-2026`) en klik op **OK**.
6. Vul naam en zakelijk e-mailadres in zodat Autodiscover het Microsoft 365-account automatisch configureert en meld aan met MFA indien gevraagd.
7. Selecteer onderaan in het profielvenster **Altijd dit profiel gebruiken** en kies het nieuwe profiel (of kies tijdelijk **Vragen welk profiel moet worden gebruikt** om te kunnen vergelijken).
8. Start Outlook opnieuw op en laat de mailbox synchroniseren.
9. Koppel eventuele lokale `.pst`-archieven weer aan via **Bestand > Openen en exporteren > Outlook-gegevensbestand openen** en controleer of de handtekening aanwezig is.

## Voorbeeld

```text output
Melding          : M2612-0359
Aanmelder        : K. de Vries (Projectbeheer)
Probleem         : Outlook blijft hangen op 'Profiel laden' en synchroniseert geen nieuwe e-mails.

Voorcontrole:
- OWA gecontroleerd: alle recente mail en agenda-items staan intact op de server.
- Lokale PST gevonden: C:\Users\kdevries\Documents\Outlook-bestanden\Archief2024.pst
- Handtekeningen aanwezig in %APPDATA%\Microsoft\Signatures.

Uitgevoerde actie:
- Via 'outlook.exe /manageprofiles' nieuw profiel 'Outlook-Schoon' aangemaakt.
- Oude profiel 'Outlook' laten staan als terugvaloptie.
- M365-account automatisch gekoppeld; Archief2024.pst opnieuw geopend in nieuw profiel.
- Resultaat: Outlook start binnen 5 seconden en synchroniseert foutloos.
```

## Veelvoorkomende fouten

- **Direct het oude profiel verwijderen**: als achteraf blijkt dat er nog een lokaal PST-pad, extra IMAP-account of specifieke weergave in stond, kun je niets meer terugzoeken.
- **Geen voorcontrole op PST-bestanden doen**: Exchange-mail staat veilig in de cloud, maar lokale PST-bestanden moet je na het aanmaken van het nieuwe profiel zelf opnieuw koppelen.
- **Nieuw profiel aanmaken terwijl Outlook nog op de achtergrond draait**: dit kan vergrendelingen op gegevensbestanden en vage foutmeldingen veroorzaken.
- **Vergeten de gebruiker te waarschuwen voor een eerste synchronisatie**: bij grote mailboxen kan het 10 tot 30 minuten duren voordat alle mappen en de zoekindex weer compleet zijn.

## Controle achteraf

Test samen met de gebruiker het verzenden en ontvangen van een testmail, het openen van de agenda, eventuele gedeelde mailboxen, handtekeningen en gekoppelde PST-archieven. Spreek af dat het oude profiel pas na een week probleemloos werken wordt opgeruimd en leg de naam van het nieuwe profiel vast in het ticket.

---
id: sd-outlook-afbeeldingen-downloaden-geblokkeerd
title: Afbeeldingen in e-mails worden niet geladen (rode kruisjes) in Outlook oplossen
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los geblokkeerde afbeeldingen en rode kruisjes in Outlook-berichten veilig op zonder de beveiliging tegen trackingpixels onnodig uit te schakelen.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Microsoft Outlook, Windows 11, Microsoft 365]
tags: [Outlook, afbeeldingen, rode kruisjes, Vertrouwenscentrum, Trust Center, HTML, trackingpixel, veilige afzenders, servicedesk, e-mail]
wp: [B1-K1-W2, B1-K1-W3]
related: [email-outlook-problemen-diagnosepad, outlook-bijlage-geblokkeerd, sd-outlook-bijlage-voorbeeldweergave-werkt-niet, sd-outlook-nieuw-profiel-aanmaken-configuratiescherm]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden regelmatig dat afbeeldingen in nieuwsbrieven, handtekeningen of leveranciersmails niet zichtbaar zijn en in plaats daarvan lege kaders of een rood kruisje tonen. In veel gevallen is dit bewuste beveiliging van Outlook, maar soms blokkeert een proxy, verlopen tijdelijke cache of onjuiste instelling het laden van afbeeldingen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Gele balk `Klik hier om afbeeldingen te downloaden` boven het bericht | Standaardbeveiliging in het Vertrouwenscentrum blokkeert externe afbeeldingen | Klik eenmalig op de balk of voeg alleen vertrouwde afzenders toe aan Veilige afzenders |
| Rood kruisje met tekst `De gekoppelde afbeelding kan niet worden weergegeven` | Externe URL is onbereikbaar, geblokkeerd door proxy/firewall of tijdelijke cache is vol | Test de afbeelding in OWA en controleer netwerk/tijdelijke Outlook-map |
| Afbeeldingen laden nergens, ook niet na handmatig klikken | Corrupte tijdelijke internetbestanden of onjuiste proxy-/TLS-instelling | Controleer Internetopties en leeg de tijdelijke Outlook-map |
| Afbeeldingen verdwijnen alleen bij één specifieke afzender | Afzender verwijst naar een lokaal bestandspad of verwijderde webserverafbeelding | Verifieer in OWA; meld terug dat het probleem bij de verzender ligt |

## Stappenplan

1. Vraag of de gebruiker boven het bericht de melding ziet: **Klik hier om afbeeldingen te downloaden**.
   - Is dit het geval, leg dan uit dat Outlook externe afbeeldingen standaard blokkeert om privacy en beveiliging (zoals trackingpixels in spam en phishing) te beschermen.
   - Wil de gebruiker afbeeldingen van een betrouwbare afzender of eigen domein voortaan automatisch zien, klik dan met de rechtermuisknop op de infobalk en kies **Afzender toevoegen aan lijst met veilige afzenders** of **Domein toevoegen aan lijst met veilige afzenders**.
2. Controleer de instellingen in het **Vertrouwenscentrum** (Klassieke Outlook):
   - Ga naar **Bestand > Opties > Vertrouwenscentrum > Instellingen voor het Vertrouwenscentrum > Automatisch downloaden**.
   - Controleer of **Afbeeldingen niet automatisch downloaden in HTML-e-mailberichten of RSS-items** staat aangevinkt. Laat dit vinkje om veiligheidsredenen bij voorkeur **aan** staan, maar controleer of **Toestaan dat downloads in e-mailberichten van afzenders en voor geadresseerden die zijn gedefinieerd in de lijst met veilige afzenders en veilige geadresseerden** is ingeschakeld.
3. Blijft er na handmatig downloaden een rood kruisje staan? Open hetzelfde bericht in **Outlook op het web (OWA)**:
   - Werkt het in OWA wel, maar in Klassieke Outlook niet? Sluit Outlook af en controleer of de tijdelijke map `Content.Outlook` vol of geblokkeerd is:

```powershell safe
# Controleer de tijdelijke Outlook-cachemap op grootte en aantal bestanden
$cachePath = "$env:LOCALAPPDATA\Microsoft\Windows\INetCache\Content.Outlook"
if (Test-Path $cachePath) {
    Get-ChildItem -Path $cachePath -Recurse -ErrorAction SilentlyContinue |
        Measure-Object -Property Length -Sum |
        Select-Object Count, @{Name = "TotaalMB"; Expression = { [math]::Round($_.Sum / 1MB, 2) } }
} else {
    Write-Output "Map Content.Outlook niet gevonden."
}
```

4. Controleer via **Internetopties** (`inetcpl.cpl` > tabblad **Geavanceerd**) dat **Versleutelde pagina's niet op schijf opslaan** (*Do not save encrypted pages to disk*) **uitgevinkt** staat; als deze aan staat, kan Outlook HTTPS-afbeeldingen niet cachen en toont het rode kruisjes.
5. Herstart Outlook en test het bericht opnieuw.

## Voorbeeld

```text output
Melding          : M2612-0371
Aanmelder        : M. Hendriks (Marketing)
Probleem         : Alle nieuwsbrieven en logo's in handtekeningen tonen een rood kruisje in Outlook, ook na klikken op 'Afbeeldingen downloaden'.

Diagnose:
- In OWA (Edge) worden de afbeeldingen wel normaal weergegeven.
- In Internetopties (inetcpl.cpl > Geavanceerd) bleek 'Versleutelde pagina's niet op schijf opslaan' aangevinkt.

Actie:
- Optie uitgevinkt en bevestigd met OK.
- Outlook herstart en 3 e-mails met externe afbeeldingen getest.
- Resultaat: afbeeldingen laden weer direct na goedkeuring van de afzender.
```

## Veelvoorkomende fouten

- **Automatisch downloaden voor iedereen inschakelen**: hiermee verzwak je de beveiliging van de werkplek, omdat aanvallers via onzichtbare trackingpixels direct kunnen zien dat een e-mailadres actief is.
- **Niet testen in OWA**: zonder OWA-test merk je niet op tijd dat een afbeelding bij de verzender zelf kapot is (dode link), waardoor je onnodig op de werkplek blijft zoeken.
- **Groepsbeleid (GPO/Intune) over het hoofd zien**: als de opties in het Vertrouwenscentrum grijs zijn, worden ze centraal beheerd door IT-beveiliging en mag de gebruiker ze niet zelf aanpassen.
- **Afbeeldingen in platte tekst verwarren met geblokkeerde afbeeldingen**: als het bericht is geopend in `Alleen tekst` in plaats van `HTML`, worden afbeeldingen helemaal niet inline weergegeven.

## Controle achteraf

Test samen met de gebruiker zowel een interne e-mail als een externe nieuwsbrief van een vertrouwde afzender. Controleer dat afbeeldingen van veilige afzenders laden en dat onbekende externe afzenders nog steeds netjes de beveiligingsbalk tonen.

---
id: sd-outlook-bijlage-voorbeeldweergave-werkt-niet
title: Voorbeeldweergave van PDF- of Office-bijlagen werkt niet in Outlook
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Herstel de ingebouwde voorbeeldweergave voor PDF-, Word- en Excel-bijlagen in het leesvenster van Outlook.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Outlook, Windows 11, Adobe Acrobat Reader]
tags: [Outlook, bijlage, voorbeeldweergave, preview handler, PDF, Word, Excel, Vertrouwenscentrum, Office-herstel, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [outlook-bijlage-geblokkeerd, email-outlook-problemen-diagnosepad, sd-outlook-afbeeldingen-downloaden-geblokkeerd, sd-outlook-nieuw-profiel-aanmaken-configuratiescherm]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Klassieke Outlook kunnen gebruikers bijlagen zoals PDF-, Word- en Excel-bestanden direct in het leesvenster bekijken zonder ze eerst op te slaan. Wanneer Outlook meldt dat er geen voorbeeldweergave kan worden getoond (*Kan geen voorbeeld van dit bestand weergeven*), ligt de oorzaak meestal bij de bijlage-instellingen in het Vertrouwenscentrum, een ontbrekende PDF-previewhandler of een beschadigde Office-registratie.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Geen enkel bestandstype toont een voorbeeldweergave | `Voorbeeld van bijlagen uitschakelen` staat aangevinkt in het Vertrouwenscentrum | Vink deze optie uit onder `Bijlagen verwerken` |
| Word en Excel werken wel, maar PDF toont foutmelding | Standaard-PDF-app (zoals Edge) levert geen Outlook-previewhandler of Adobe-optie staat uit | Stel Adobe Acrobat Reader correct in en schakel PDF-voorbeelden in |
| Alleen Word- of Excel-bijlagen geven fout bij voorbeeldweergave | Office-previewhandler is beschadigd of uitgeschakeld in het Vertrouwenscentrum | Controleer de previewlijst in Outlook en voer een Office Snel herstel uit |
| Bestand kan helemaal niet worden geopend of gedownload | Onveilig bestandstype geblokkeerd door Outlook of beveiligingsbeleid | Controleer de extensie (zie blokkade van onveilige bijlagen) |

## Stappenplan

1. Controleer de bijlage-instellingen in Klassieke Outlook:
   - Ga naar **Bestand > Opties > Vertrouwenscentrum > Instellingen voor het Vertrouwenscentrum > Bijlagen verwerken**.
   - Zorg dat **Voorbeeld van bijlagen uitschakelen** **niet** is aangevinkt.
   - Klik op **Voorbeeldweergaven voor bijlagen en documenten...** en controleer of de benodigde handlers zijn aangevinkt (zoals `Microsoft Word-voorbeeldweergave`, `Microsoft Excel-voorbeeldweergave` en `PDF Preview Handler`).
2. Controleer bij PDF-problemen welke applicatie in Windows aan `.pdf` is gekoppeld:

```powershell safe
# Controleer de huidige bestandskoppeling voor .pdf
cmd /c assoc .pdf
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.pdf\UserChoice" -ErrorAction SilentlyContinue |
    Select-Object ProgId
```

3. Werkt alleen PDF-voorbeeldweergave niet en is Adobe Acrobat Reader geïnstalleerd?
   - Open **Adobe Acrobat Reader** en ga naar **Menu > Voorkeuren > Algemeen**.
   - Vink **PDF-miniatuurvoorbeelden inschakelen in Windows Verkenner** aan en klik op **OK**.
   - Controleer via **Windows-instellingen > Apps > Standaard-apps** dat `.pdf` aan Adobe Acrobat Reader is gekoppeld (als dat binnen het organisatiebeleid past).
4. Werken Word-, Excel- of PowerPoint-voorbeelden niet?
   - Sluit alle Office-apps, open **Windows-instellingen > Apps > Geïnstalleerde apps**, zoek **Microsoft 365-apps**, klik op **Wijzigen** en voer eerst **Snel herstel** uit.
   - Controleer bij blijvende klachten of **Beveiligde weergave** (*Protected View*) in Word of Excel de preview blokkeert bij bepaalde bestanden.
5. Herstart Outlook en test de voorbeeldweergave op zowel een PDF- als een Word-bijlage.

## Voorbeeld

```text output
Melding          : M2612-0388
Aanmelder        : R. Bakker (Administratie)
Probleem         : Fout 'Kan geen voorbeeld van dit bestand weergeven omdat er geen previewer is geinstalleerd' bij alle PDF-facturen.

Controle:
- Word- en Excel-bijlagen tonen wel normaal een voorbeeld.
- UserChoice voor .pdf stond op MSEdgePDF na een Windows-update.
- Adobe Acrobat Reader was wel aanwezig op de werkplek.

Actie:
- In Adobe Acrobat Reader 'PDF-miniatuurvoorbeelden inschakelen in Windows Verkenner' geactiveerd.
- In Outlook Vertrouwenscentrum gecontroleerd dat PDF Preview Handler aangevinkt staat.
- Outlook herstart; PDF-facturen tonen weer direct een voorbeeld in het leesvenster.
```

## Veelvoorkomende fouten

- **Verwarren van voorbeeldweergave met openen**: een bijlage die geen voorbeeld toont, kan vaak wel gewoon geopend worden door te dubbelklikken. Bevestig dit eerst zodat de gebruiker verder kan werken bij spoed.
- **Vergeten dat Adobe 64-bit en Outlook 32-bit/64-bit op elkaar moeten aansluiten**: bij een mismatch of verouderde Reader-versie werkt de PDF-previewhandler soms niet betrouwbaar.
- **Beveiligingsinstellingen blind uitschakelen**: zet Beveiligde weergave niet permanent uit voor alle documenten; dat verlaagt de bescherming tegen kwaadaardige macro's en bijlagen.
- **Outlook niet herstarten na aanpassing in Adobe of Windows**: previewhandlers worden tijdens het starten van Outlook ingeladen.

## Controle achteraf

Laat de gebruiker in Outlook een PDF-bijlage en een Word- of Excel-bijlage aanklikken in het leesvenster. Controleer dat de voorbeeldweergave zonder foutmelding verschijnt en dat de bijlage ook normaal te openen is. Noteer in het ticket welke previewhandler is hersteld.

---
id: sd-outlook-vergaderverzoek-dubbel-of-verdwenen
title: Dubbele of verdwenen agenda-afspraken bij gedeelde agenda's en mobiele sync onderzoeken
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Onderzoek en verhelp verdwenen, verplaatste of dubbele vergaderverzoeken in gedeelde Outlook-agenda's en bij mobiele synchronisatie.
kind: troubleshooting
platform: Microsoft 365
difficulty: gevorderd
tech: [Microsoft Outlook, Exchange Online, iOS / Android]
tags: [Outlook, agenda, vergaderverzoek, gedeelde agenda, gemachtigde, delegate, mobiele sync, iOS, verdwenen afspraak, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-outlook-gedeelde-agenda-synchronisatie-probleem, email-outlook-problemen-diagnosepad, sd-outlook-cache-modus-versus-online, sd-outlook-nieuw-profiel-aanmaken-configuratiescherm]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verdwenen of dubbele vergaderverzoeken zijn voor gebruikers, directiesecretaresses en managers een urgente storing: afspraken worden gemist of ruimtes lijken dubbel geboekt. Dit artikel geeft een gestructureerd diagnosepad om snel te bepalen of de oorzaak zit in gemachtigdenrechten, de lokale Outlook-cache of een mobiele agenda-app.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Uitnodiging verdwijnt uit Postvak IN na accepteren | Standaardgedrag van Outlook (`Vergaderverzoeken na beantwoorden verwijderen`) | Controleer map `Verwijderde items` en leg uit dat de afspraak in de agenda staat |
| Afspraak is wel zichtbaar in OWA, niet in Klassieke Outlook | Verouderde gedeelde agendacache of filter op de agendaweergave | Controleer `Verbeteringen voor gedeelde agenda's` en schakel weergavefilters uit |
| Afspraak verdwijnt of wijzigt onverklaarbaar bij gedeelde agenda | Gemachtigde (delegate) en eigenaar accepteren/bewerken tegelijk of via Apple Mail/ActiveSync | Inventariseer alle gemachtigden en controleer welke mobiele apps gekoppeld zijn |
| Vergadering verschijnt dubbel of verstuurt herhaaldelijk updates | Verouderde mobiele client (zoals native iOS Mail/Agenda) of corrupte reeksafspraak | Laat de gebruiker overstappen op de officiële Microsoft Outlook-app en maak reeks opnieuw aan |

## Stappenplan

1. **Gebruik Outlook op het web (OWA) als bron van waarheid**:
   - Laat de eigenaar van de agenda inloggen op `outlook.office.com` en controleer of de afspraak daar ontbreekt, dubbel staat of wel correct zichtbaar is.
   - Staat de afspraak in OWA **wel** goed? Dan is het een lokaal weergave- of cacheprobleem in Klassieke Outlook.
   - Staat de afspraak in OWA **ook** fout of ontbreekt hij? Dan is de wijziging op serverniveau doorgevoerd (door een gemachtigde, regel of mobiele client).
2. **Controleer gedeelde agenda-instellingen in Klassieke Outlook** (als OWA wel klopt):
   - Ga naar **Bestand > Accountinstellingen > Accountinstellingen**, dubbelklik op het Exchange-account, klik op **Meer instellingen > tabblad Geavanceerd** en controleer dat **Verbeteringen voor gedeelde agenda's inschakelen** aan staat.
   - Controleer in de agenda op het tabblad **Beeld** of **Weergave opnieuw instellen** helpt (om verborgen filters op categorie of status op te heffen).
3. **Controleer gemachtigden en regels**:
   - Ga bij de eigenaar naar **Bestand > Accountinstellingen > Toegang voor gemachtigden** en noteer wie agenda-rechten heeft en waar vergaderverzoeken naartoe gaan (`Mijn gemachtigden en mijzelf` of `Alleen mijn gemachtigden`).
   - Controleer Postvak IN-regels op automatische verplaatsing of verwijdering van vergaderverzoeken.
4. **Controleer gekoppelde mobiele apparaten**:
   - Vraag of de eigenaar of een gemachtigde de agenda gebruikt via de standaard **iOS Mail/Agenda-app** in plaats van de **Microsoft Outlook mobiele app**. Bij complexe gedeelde agenda's en terugkerende afspraken veroorzaakt de native iOS-sync regelmatig dubbele updates of verdwenen afspraken.
5. **Escaleer indien nodig met exacte gegevens naar de 2e lijn** (Exchange Online-beheer kan agendalogboeken uitlezen):

```powershell safe
# Voorbeeld voor 2e lijn Exchange Online: wijzigingslogboek van een specifieke afspraak opvragen
Get-CalendarDiagnosticObjects -Identity "directie@bedrijf.nl" `
    -Subject "Kwartaaloverleg MT" |
    Select-Object OriginalLastModifiedTime, ResponsibleUserName, ClientInfoString, CalendarLogTriggerAction |
    Format-Table -AutoSize
```

## Voorbeeld

```text output
Melding          : M2612-0402
Aanmelder        : E. Willems (Directiesecretariaat)
Probleem         : Terugkerend MT-overleg verdween twee keer uit de agenda van de directeur.

Onderzoek:
- In OWA bleek de afspraak inderdaad verwijderd uit de agenda.
- Gemachtigde beheert de agenda in Klassieke Outlook; directeur gebruikte standaard iOS Agenda-app op iPhone.
- 2e lijn bevestigde via Get-CalendarDiagnosticObjects dat een wijziging vanuit iOS-client de reeks annuleerde.

Oplossing:
- Account van directeur uit standaard iOS Mail/Agenda verwijderd en opnieuw ingesteld in Microsoft Outlook-app.
- Terugkerende MT-afspraak opnieuw ingepland; sindsdien geen verdwenen afspraken meer.
```

## Veelvoorkomende fouten

- **Alleen op het scherm van de gemachtigde kijken**: controleer altijd eerst de agenda van de **eigenaar** in OWA om te zien wat Exchange werkelijk heeft opgeslagen.
- **Terugkerende afspraken eindeloos blijven bewerken**: een beschadigde reeksafspraak blijft vaak problemen geven. Annuleren en een nieuwe reeks aanmaken is meestal sneller en schoner.
- **Mobiele apparaten vergeten in de intake**: gebruikers vergeten vaak dat ze hun zakelijke agenda ook op een privételefoon of iPad hebben gekoppeld.
- **Escaleren zonder onderwerp en tijdstip**: zonder exact onderwerp, datum en e-mailadres van de agenda-eigenaar kan de 2e lijn geen gerichte `Get-CalendarDiagnosticObjects`-analyse uitvoeren.

## Controle achteraf

Test samen met eigenaar en gemachtigde het aanmaken, wijzigen en verplaatsen van een testafspraak en verifieer dat de wijziging binnen enkele minuten gelijk staat in OWA, Klassieke Outlook en op mobiel. Leg bij escalatie altijd agenda-eigenaar, gemachtigden, exact onderwerp, datum/tijd en gebruikte clients vast in het ticket.

---
id: sd-outlook-automatische-antwoorden-externe-vs-intern
title: Automatisch antwoord (Out of Office) werkt intern wel maar niet voor externe afzenders
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los problemen op waarbij het afwezigheidsbericht in Outlook wel naar collega's wordt verstuurd maar niet naar externe afzenders.
kind: troubleshooting
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Outlook, Exchange Online, Microsoft 365]
tags: [Outlook, automatisch antwoord, Out of Office, OOF, afwezigheid, extern, Remote Domain, Exchange Online, servicedesk, e-mail]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-out-of-office-automatisch-antwoord-instellen-hulp, exo-message-trace-mailflow, email-outlook-problemen-diagnosepad, sd-outlook-verzonden-items-gedeelde-mailbox]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelvoorkomende melding vlak voor vakanties is dat het automatisch antwoord (*Out of Office*) wel bij collega's aankomt, maar niet bij externe klanten of leveranciers. Dit artikel helpt je snel onderscheid te maken tussen een gebruikersinstelling, het eenmalig-per-afzender-gedrag van Exchange en een blokkade op tenantniveau.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Geen enkele externe afzender ontvangt een automatisch antwoord | Tabblad `Buiten mijn organisatie` is niet aangevinkt of staat op `Alleen mijn contactpersonen` | Schakel het tabblad in en kies `Iedereen buiten mijn organisatie` |
| Eerste test vanaf eigen Gmail werkte wel, tweede test niet meer | Exchange stuurt standaard slechts één OOF-bericht per afzender per ingeschakelde periode | Leg het gedrag uit; test eventueel opnieuw door OOF uit en weer aan te zetten |
| Instelling staat goed bij gebruiker, maar externen krijgen niets | `Remote Domain` in Exchange Online blokkeert externe OOF-berichten (`AllowedOOFType`) | Controleer Remote Domain-instelling of escaleer naar 2e lijn |
| Externe afzender ontvangt niets, maar mail kwam via distributielijst of nieuwsbrief | Exchange verstuurt geen OOF op bulkmail of bepaalde distributielijsten om mailloops te voorkomen | Controleer via Message Trace of het een directe mail was |

## Stappenplan

1. Laat de gebruiker de instelling controleren in **Outlook op het web (OWA)** (`Instellingen > E-mail > Automatische antwoorden`) of in **Klassieke Outlook** (`Bestand > Automatische antwoorden`):
   - Controleer of **Automatische antwoorden verzenden** is ingeschakeld en of de opgegeven start- en einddatum kloppen.
   - Open het tabblad **Buiten mijn organisatie**.
   - Vink **Automatische antwoorden verzenden aan personen buiten mijn organisatie** aan.
   - Kies **Iedereen buiten mijn organisatie** (en dus niet `Alleen mijn contactpersonen`).
   - Controleer dat het tekstvak op het externe tabblad ook echt gevuld is; de tekst van het interne tabblad wordt niet automatisch overgenomen.
2. Vraag hoe de gebruiker heeft getest:
   - Heeft de gebruiker eerder op dezelfde dag al een testmail gestuurd vanaf hetzelfde externe adres? Dan stuurt Exchange bewust geen tweede automatisch antwoord meer zolang de OOF-status tussendoor niet is uit- en aangezet.
3. Controleer (als je rechten hebt in Exchange Online PowerShell, of geef dit mee aan de 2e lijn) zowel de mailboxinstelling als het externe domeinbeleid:

```powershell safe
# Controleer de OOF-configuratie van de gebruiker
Get-MailboxAutoReplyConfiguration -Identity "s.jansen@bedrijf.nl" |
    Format-List AutoReplyState, ExternalAudience, StartTime, EndTime

# Controleer of externe automatische antwoorden op tenantniveau zijn toegestaan
Get-RemoteDomain |
    Format-Table Name, DomainName, AllowedOOFType, AutoReplyEnabled -AutoSize
```

4. Let bij `AllowedOOFType` op de waarde: voor externe automatische antwoorden moet deze op `External` of `ExternalLegacy` staan (bij `InternalLegacy` of `None` worden externe OOF-berichten geblokkeerd).
5. Controleer bij blijvende klachten via **Message Trace** in het Exchange-beheercentrum of Exchange het OOF-bericht wel heeft gegenereerd en of het bij de ontvangende mailserver is afgeleverd of tegengehouden.

## Voorbeeld

```text output
Melding          : M2612-0415
Aanmelder        : S. Jansen (Verkoop)
Probleem         : Collega's krijgen mijn afwezigheidsmelding wel, maar klanten niet.

Controle via Exchange Online PowerShell:
AutoReplyState   : Scheduled
ExternalAudience : Known
StartTime        : 10-12-2026 08:00:00
EndTime          : 18-12-2026 17:00:00

Oorzaak:
- ExternalAudience stond op 'Known' (Alleen mijn contactpersonen) in plaats van 'All'.

Actie:
- Samen met gebruiker in Outlook de optie gewijzigd naar 'Iedereen buiten mijn organisatie'.
- Testmail vanaf extern testadres verzonden; automatisch antwoord binnen 1 minuut ontvangen.
```

## Veelvoorkomende fouten

- **Vergeten de tekst op het tweede tabblad in te vullen**: veel gebruikers vullen alleen `Binnen mijn organisatie` in en laten `Buiten mijn organisatie` leeg.
- **Te vaak testen vanaf hetzelfde privé-adres**: doordat Exchange per OOF-periode maar één antwoord per afzender verstuurt, lijkt het bij de tweede test alsof de functie kapot is.
- **Tijdzonefout bij geplande periode**: als de tijdzone in OWA verkeerd staat, gaat het automatisch antwoord uren te vroeg of te laat aan.
- **Verwachten dat een regel hetzelfde werkt als OOF**: een eigen Postvak IN-regel voor antwoorden kan oneindige mailloops veroorzaken; gebruik altijd de officiële functie Automatische antwoorden.

## Controle achteraf

Laat eenmalig een testbericht sturen vanaf een extern e-mailadres dat nog niet eerder tijdens deze OOF-periode heeft gemaild. Bevestig dat de externe tekst netjes aankomt en noteer in het ticket of `ExternalAudience` op `All` staat en welke einddatum is ingesteld.

---
id: sd-outlook-nieuwe-outlook-terug-naar-klassiek
title: Overschakelen tussen Klassieke Outlook en Nieuwe Outlook (en wat wel/niet meegaat zoals PST)
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Begeleid gebruikers veilig bij het terugschakelen van Nieuwe Outlook naar Klassieke Outlook en leg helder uit welke functies en bestanden verschillen.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Microsoft Outlook, Windows 11, Microsoft 365]
tags: [Outlook, Nieuwe Outlook, Klassieke Outlook, terugschakelen, PST, COM-invoegtoepassing, toggle, migratie, servicedesk, werkplek]
wp: [B1-K1-W1, B1-K1-W2]
related: [email-outlook-problemen-diagnosepad, sd-outlook-nieuw-profiel-aanmaken-configuratiescherm, sd-outlook-bijlage-voorbeeldweergave-werkt-niet, sd-outlook-cache-modus-versus-online]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Steeds meer gebruikers schakelen per ongeluk of uit nieuwsgierigheid over naar de **Nieuwe Outlook voor Windows** en bellen vervolgens de servicedesk omdat hun lokale `.pst`-archieven, bedrijfsinvoegtoepassingen (COM add-ins) of vertrouwde knoppen verdwenen zijn. Met dit artikel schakel je de gebruiker probleemloos terug naar **Klassieke Outlook** en leg je duidelijk uit wat wel en niet meegaat.

## Verschillen tussen Klassieke Outlook en Nieuwe Outlook

| Onderdeel | Klassieke Outlook (`Outlook (classic)`) | Nieuwe Outlook (`Outlook (new)`) |
| --- | --- | --- |
| Exchange / Microsoft 365-mail en agenda | Volledig ondersteund met lokale OST-cache | Volledig ondersteund (webgebaseerde architectuur) |
| Lokale `.pst`-archiefbestanden | Volledig lezen, schrijven en verplaatsen | Beperkte ondersteuning (afhankelijk van versie; niet alle acties werken) |
| Klassieke COM-invoegtoepassingen (CRM/ERP/TOPdesk) | Volledig ondersteund | Niet ondersteund; alleen moderne web-invoegtoepassingen werken |
| Lokale `.oft`-sjablonen en snelle stappen | Volledig ondersteund | Werken anders of worden niet automatisch overgenomen |
| Gedeelde mailboxen | Volledig, inclusief geavanceerde mappen en regels | Ondersteund, maar sommige beheeropties wijken af |
| Handtekeningen | Cloudhandtekeningen en lokale handtekeningen | Alleen cloudhandtekeningen (roaming signatures) |

## Stappenplan

1. **Terugschakelen vanuit Nieuwe Outlook**:
   - Kijk rechtsboven in de titelbalk van Nieuwe Outlook naar de schakelaar **Nieuwe Outlook** en zet deze **uit**.
   - Staat de schakelaar er niet? Klik dan op het tabblad **Help** en kies **Ga naar klassieke Outlook**.
   - Bevestig eventueel het feedbackvenster (of klik op **Feedback overslaan**). Nieuwe Outlook sluit af en Klassieke Outlook start weer op.
2. **Startmenu en taakbalk controleren**:
   - Veel gebruikers hebben ongemerkt het pictogram van `Outlook (new)` vastgemaakt aan de taakbalk.
   - Zoek in het Startmenu op **Outlook**: je ziet vaak zowel **Outlook (classic)** als **Outlook (new)**.
   - Maak **Outlook (new)** los van de taakbalk en maak **Outlook (classic)** vast, zodat de gebruiker morgen niet opnieuw in Nieuwe Outlook belandt.
3. **Controleren welke Outlook-versies aanwezig zijn (PowerShell)**:

```powershell safe
# Controleer of Nieuwe Outlook (Store/Appx) is geinstalleerd
Get-AppxPackage -Name "*Microsoft.OutlookForWindows*" |
    Select-Object Name, Version

# Controleer of Klassieke Outlook aanwezig is
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\OUTLOOK.EXE" -ErrorAction SilentlyContinue |
    Select-Object "(default)"
```

4. **Verwachtingen managen bij de gebruiker**:
   - Leg uit dat e-mails in Exchange/Microsoft 365 veilig in de cloud staan en niet verloren gaan door het wisselen.
   - Controleer na het openen van Klassieke Outlook of eventuele lokale `.pst`-bestanden en bedrijfsinvoegtoepassingen (zoals Teams-vergadering of CRM-knoppen) direct weer zichtbaar zijn.

## Voorbeeld

```text output
Melding          : M2612-0430
Aanmelder        : J. de Groot (Juridische Zaken)
Probleem         : Na een update ziet Outlook er anders uit en zijn alle lokale archiefmappen (.pst) en de CRM-knop verdwenen.

Diagnose:
- Gebruiker bleek via de schakelaar rechtsboven te zijn overgestapt naar Nieuwe Outlook.
- Klassieke Outlook (OUTLOOK.EXE) was nog volledig geinstalleerd.

Actie:
- Via Help > Ga naar klassieke Outlook teruggeschakeld naar Klassieke Outlook.
- Pictogram op de taakbalk vervangen door 'Outlook (classic)'.
- Gecontroleerd: lokale PST-archieven en CRM-invoegtoepassing zijn weer direct bruikbaar.
```

## Veelvoorkomende fouten

- **Denken dat de PST-bestanden gewist zijn**: Nieuwe Outlook verwijdert de lokale `.pst`-bestanden niet; ze blijven gewoon op schijf staan en zijn direct weer zichtbaar in Klassieke Outlook.
- **Taakbalkpictogram niet aanpassen**: als het pictogram van `Outlook (new)` op de taakbalk blijft staan, klikt de gebruiker de volgende dag weer op de verkeerde app en belt opnieuw.
- **Klassieke Outlook proberen te verwijderen of herinstalleren**: meestal is Klassieke Outlook nog gewoon aanwezig en volstaat terugschakelen.
- **Organisatiebeleid vergeten**: sommige organisaties blokkeren de schakelaar `Nieuwe Outlook` bewust via Intune of groepsbeleid; meld herhaalde meldingen daarom als signaal bij Werkplekbeheer.

## Controle achteraf

Sluit Klassieke Outlook een keer af en laat de gebruiker het programma zelf opnieuw starten via het aangepaste pictogram op de taakbalk. Verifieer dat Klassieke Outlook opent met de juiste mailbox, lokale archieven en benodigde invoegtoepassingen.

---
id: sd-outlook-verzend-ontvang-fout-0x8004010f
title: Outlook verzend/ontvang-fouten (0x8004010F, 0x800CCC0E) stap voor stap oplossen
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los veelvoorkomende Outlook verzend- en ontvangfouten zoals 0x8004010F en 0x800CCC0E gestructureerd op via netwerk-, authenticatie- en profielcontroles.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Windows 11]
tags: [Outlook, 0x8004010F, 0x800CCC0E, verzenden en ontvangen, foutcode, netwerk, OST, profiel, offline, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [outlook-per-ongeluk-offline, sd-outlook-nieuw-profiel-aanmaken-configuratiescherm]
status: practice
errorcodes: [0x8004010F, 0x800CCC0E]
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Klassieke Outlook bij het verzenden of ontvangen een foutmelding geeft zoals `0x8004010F` (*Het Outlook-gegevensbestand is niet toegankelijk*) of `0x800CCC0E` (*Kan geen verbinding maken met de server*), blijven berichten vastzitten in Postvak UIT. Met dit stappenplan herken je de betekenis van beide foutcodes en los je de oorzaak systematisch op.

## Diagnose en oorzaken

| Foutcode / Symptoom | Betekenis en waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| `0x8004010F` (`Outlook-gegevensbestand is niet toegankelijk`) | Beschadigd Outlook-profiel of verplaatst/ontoegankelijk `.ost`- of `.pst`-bestand | Controleer pad naar gegevensbestand; maak bij aanhoudende fout een nieuw Outlook-profiel aan |
| `0x800CCC0E` (`Kan geen verbinding maken met de server`) | Netwerk-, VPN-, proxy- of firewallblokkade, of onjuiste SMTP/IMAP-poort bij extern account | Test internet/DNS en poortverbinding; controleer serverinstellingen |
| Statusbalk toont `Offline werken` of `Wachtwoord vereist` | Outlook staat handmatig offline of Modern Auth-token is verlopen | Schakel `Offline werken` uit of klik op `Wachtwoord vereist` om opnieuw aan te melden |
| Eén bericht blijft hangen in `Postvak UIT` met grote bijlage | Bericht overschrijdt de maximale berichtgrootte en blokkeert volgende berichten | Zet tijdelijk `Offline werken` aan, verplaats het grote bericht naar Concepten en ga weer online |

## Stappenplan

1. **Controleer de statusbalk onderin Outlook**:
   - Staat er **Offline werken**? Ga naar tabblad **Verzenden/ontvangen** en klik op **Offline werken** om de knop uit te schakelen.
   - Staat er **Wachtwoord vereist** of **Verbinding verbroken**? Klik op de melding en meld opnieuw aan met MFA.
2. **Test de netwerkverbinding met Exchange Online** (vooral bij `0x800CCC0E`):

```powershell safe
# Test bereikbaarheid van Exchange Online (HTTPS poort 443)
Test-NetConnection -ComputerName outlook.office365.com -Port 443 |
    Select-Object ComputerName, RemoteAddress, RemotePort, TcpTestSucceeded
```

   - Is `TcpTestSucceeded` gelijk aan `False`? Controleer wifi, VPN, proxy-instellingen of tijdelijke netwerkstoring voordat je aan Outlook zelf sleutelt.
   - Gebruikt de gebruiker een POP/IMAP-account in plaats van Exchange? Controleer dan de servernaam, poortnummers en SSL/TLS-versleuteling bij de mailprovider.
3. **Test in Veilige modus** om invoegtoepassingen uit te sluiten:
   - Sluit Outlook, druk op `Win + R`, typ `outlook.exe /safe` en druk op **Enter**.
   - Werkt verzenden en ontvangen in veilige modus wel? Schakel dan problematische COM-invoegtoepassingen uit via **Bestand > Opties > Invoegtoepassingen**.
4. **Los `0x8004010F` op via profiel- of gegevensbestandherstel**:
   - Controleer via **Bestand > Accountinstellingen > Accountinstellingen > tabblad Gegevensbestanden** of het gekoppelde bestand nog op die locatie bestaat (bijvoorbeeld bij een verplaatste PST op een netwerkschijf).
   - Bij een Exchange-account met aanhoudende `0x8004010F`: maak een nieuw Outlook-profiel aan naast het bestaande profiel via `outlook.exe /manageprofiles`.
5. **Controleer Postvak UIT**:
   - Verwijder of verklein eventuele geblokkeerde berichten met een te grote bijlage (boven de ingestelde limiet, vaak 25-35 MB).

## Voorbeeld

```text output
Melding          : M2612-0447
Aanmelder        : T. Brouwer (Logistiek)
Probleem         : Bij elke klik op Verzenden/ontvangen verschijnt fout 0x8004010F ('Het Outlook-gegevensbestand is niet toegankelijk').

Diagnose:
- Test-NetConnection naar outlook.office365.com poort 443: TcpTestSucceeded = True.
- OWA werkt zonder problemen.
- In tabblad Gegevensbestanden bleek de profielverwijzing naar het OST-bestand beschadigd na een onverwachte herstart.

Oplossing:
- Via 'outlook.exe /manageprofiles' nieuw profiel 'Outlook-Hersteld' aangemaakt.
- M365-account opnieuw gekoppeld en laten synchroniseren.
- Resultaat: verzenden en ontvangen werkt weer foutloos en vastgelopen mail uit Postvak UIT is verstuurd.
```

## Veelvoorkomende fouten

- **Netwerk niet eerst testen bij `0x800CCC0E`**: als VPN, proxy of firewall de verbinding blokkeert, heeft het aanmaken van een nieuw Outlook-profiel geen enkele zin.
- **PST-bestanden op een netwerkschijf of OneDrive laten staan**: dit wordt niet ondersteund door Microsoft en leidt vaak tot `0x8004010F` en bestandsbeschadiging.
- **Vergeten een vastgelopen bericht uit Postvak UIT te halen**: één foutief bericht kan de hele wachtrij blokkeren terwijl de verbinding zelf al hersteld is.
- **Direct het oude profiel wissen bij `0x8004010F`**: behoud het oude profiel tot je zeker weet dat alle mappen en eventuele PST-bestanden weer aanwezig zijn.

## Controle achteraf

Klik op **Verzenden/ontvangen > Alle mappen verzenden/ontvangen** en controleer dat de voortgangsbalk zonder foutmelding afrondt. Laat de gebruiker een testbericht sturen en ontvangen en leg de exacte foutcode plus oorzaak vast in het ticket.

---
id: sd-outlook-distributielijst-vs-m365-groep-verschil
title: Verschil tussen Distributielijst, Gedeelde Mailbox en Microsoft 365-groep uitleggen aan gebruikers
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Help gebruikers en aanvragers de juiste samenwerkingsvorm in Microsoft 365 te kiezen door helder het verschil tussen distributielijst, gedeelde mailbox en M365-groep uit te leggen.
kind: reference
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft 365, Exchange Online, Microsoft Teams]
tags: [distributielijst, gedeelde mailbox, shared mailbox, Microsoft 365-groep, Teams, keuzehulp, aanvraag, gebruikersuitleg, servicedesk, e-mail]
wp: [B1-K1-W1, B1-K1-W2]
related: [outlook-gedeelde-mailbox-diagnose, sd-outlook-verzonden-items-gedeelde-mailbox, sd-outlook-vergaderverzoek-dubbel-of-verdwenen, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers vragen regelmatig om "een groepsmailadres" zonder precies te weten wat ze nodig hebben. Kiezen voor het verkeerde type leidt later tot frustratie, migratiewerk of onnodige Teams-wildgroei. Met deze keuzehulp leg je in begrijpelijke taal het verschil uit tussen een **Distributielijst**, een **Gedeelde Mailbox** en een **Microsoft 365-groep** en registreer je direct de juiste aanvraag.

## Vergelijking voor intake en gebruikersuitleg

| Kenmerk | Distributielijst | Gedeelde Mailbox | Microsoft 365-groep |
| --- | --- | --- | --- |
| Eigen centraal postvak | Nee; mail wordt alleen doorgestuurd naar leden | Ja; gedeeld Postvak IN, mappen en Verzonden items | Ja; groepspostvak in Outlook (leden kunnen ook kopie in eigen inbox krijgen) |
| Zichtbaar wie een mail al heeft opgepakt | Nee; iedereen krijgt een eigen losse kopie | Ja; met mappen, categorieën en gezamenlijke Verzonden items | Beperkt voor klantenservice; meer gericht op interne teamcommunicatie |
| Verzenden vanuit het groepsadres | Alleen met extra `Send As`-recht; geen centrale Verzonden map | Ja, standaard bedoeld voor `Verzenden als` of `Verzenden namens` | Mogelijk met rechten, maar minder geschikt als formele balie-inbox |
| Gedeelde bestanden, SharePoint en Teams | Nee | Nee (wel een gedeelde agenda) | Ja; inclusief SharePoint-site, gedeelde agenda en optioneel Microsoft Teams |
| Gebruikelijk doel | Aankondigingen naar een afdeling (`alle-medewerkers@`) | Klantenservice, receptie, facturen (`info@`, `facturen@`) | Projectteams en afdelingen die samen documenten en agenda's delen |
| Standaard licentie nodig | Nee | Nee (tot 50 GB, zonder directe aanmelding) | Nee voor de groep zelf (leden hebben wel hun eigen M365-licentie) |

## Stappenplan

Gebruik deze drie intakevragen om samen met de aanvrager binnen twee minuten de juiste keuze te maken:

1. **Vraag 1: Moet het adres alleen berichten doorsturen naar een lijst mensen, zonder gezamenlijke opvolging?**
   - **Ja**: kies een **Distributielijst**.
2. **Vraag 2: Moeten collega's samen inkomende mails (vaak van externe klanten of leveranciers) afhandelen, ordenen in mappen en namens dat adres antwoorden?**
   - **Ja**: kies een **Gedeelde Mailbox**.
3. **Vraag 3: Wil een project- of afdelingsteam naast een gezamenlijk adres ook samen bestanden bewerken in SharePoint en chatten/vergaderen in Microsoft Teams?**
   - **Ja**: kies een **Microsoft 365-groep** (eventueel direct gekoppeld aan een Team).
4. **Leg de keuze vast in het aanvraagticket** met dit standaardoverzicht voor de 2e lijn of uitvoering:

```text safe
=== INTAKE AANVRAAG GROEPSADRES / SAMENWERKING ===
Gekozen type          : [Distributielijst / Gedeelde Mailbox / Microsoft 365-groep]
Gewenste weergavenaam : [Bijv. Crediteurenadministratie]
Gewenst e-mailadres   : [Bijv. facturen@bedrijf.nl]
Doel / toelichting    : [Korte omschrijving van het gebruik]
Eigenaar / beheerder  : [Naam en e-mailadres verantwoordelijke]
Leden / gebruikers    : [Lijst met namen/accounts]
Externe afzenders     : [Mogen externen naar dit adres mailen? Ja / Nee]
Verzendrechten        : [Alleen lezen / Verzenden als / Verzenden namens]
```

## Voorbeeld

```text output
Melding          : M2612-0461
Aanmelder        : N. Vermeulen (Facilitair)
Oorspronkelijke vraag: "Kunnen jullie een distributielijst facilitairezaken@bedrijf.nl aanmaken voor ons team van 5 mensen?"

Intakegesprek:
- Team wil zien welke meldingen al beantwoord zijn en samen antwoorden vanaf facilitairezaken@bedrijf.nl.
- Team heeft geen nieuwe SharePoint-site of apart Teams-kanaal nodig.

Advies en resultaat:
- Uitgelegd dat een distributielijst geen gezamenlijke inbox of Verzonden items heeft.
- In overleg met aanmelder omgezet naar aanvraag voor een Gedeelde Mailbox.
- Gedeelde mailbox facilitairezaken@bedrijf.nl ingericht met Full Access, Send As en MessageCopyForSentAsEnabled.
```

## Veelvoorkomende fouten

- **Blind aanmaken wat de gebruiker letterlijk noemt**: veel gebruikers zeggen "distributielijst" terwijl ze eigenlijk een gedeelde mailbox bedoelen. Doorvragen voorkomt herbouw achteraf.
- **Een Gedeelde Mailbox gebruiken voor grootschalige bestandsdeling**: een gedeelde mailbox heeft geen SharePoint-documentbibliotheek; daarvoor is een Microsoft 365-groep of Teams-omgeving bedoeld.
- **Geen eigenaar vastleggen**: zonder benoemde eigenaar is bij functiewisselingen later onduidelijk wie mag beslissen over nieuwe leden of opheffing.
- **Externe mailontvangst vergeten te vragen**: bij een distributielijst of M365-groep staat ontvangen vanaf externe afzenders soms standaard uit, waardoor externe mails onverwacht bouncen.

## Controle achteraf

Vat de gemaakte keuze kort samen richting de aanvrager (inclusief naam, e-mailadres en wat collega's wel en niet met dit type kunnen). Controleer na oplevering met de eigenaar of het adres werkt zoals afgesproken en sluit het ticket met volledige documentatie van eigenaar en leden.
