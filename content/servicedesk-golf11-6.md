---
id: vergaderruimte-boeken-outlook-weigering
title: Vergaderruimte boeken in Outlook: automatische weigeringen begrijpen
category: servicedesk
subcategory: e-mail en agenda
description: Verklaart waarom ruimteboekingen automatisch worden geweigerd en hoe je met de gebruiker de oorzaak vindt en oplost.
kind: troubleshooting
platform: Microsoft 365 / Exchange Online / Outlook
difficulty: gemiddeld
tech: [Outlook, Exchange Online, Ruimtepostvak, PowerShell]
tags: [vergaderruimte, ruimtepostvak, weigering, boeken, agenda, conflict, boekingsvenster, outlook]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vergaderruimte is een ruimtepostvak in Exchange. Dat postvak accepteert of weigert uitnodigingen automatisch. Met dit artikel lees je de weigering en bepaal je of de gebruiker iets anders moet doen of dat de ruimte-instelling moet wijzigen.

## Veelvoorkomende oorzaken

| Melding of symptoom | Waarschijnlijke oorzaak | Actie |
| --- | --- | --- |
| Ruimte is op dat tijdstip bezet | Conflict met een bestaande boeking | Ander tijdstip of andere ruimte kiezen |
| Wederkerende reeks geweigerd | Eén van de herhalingen botst, of herhaling is niet toegestaan | Reeks korter maken of per datum boeken |
| Boeking te ver vooruit geweigerd | Buiten het boekingsvenster van de ruimte | Later boeken of venster aanpassen |
| Vergadering te lang | Boven de maximale duur | Vergadering inkorten of limiet aanpassen |
| Geen toestemming | De ruimte accepteert alleen bepaalde personen of groepen | Gebruiker toevoegen aan toegestane lijst |
| Reactie blijft uit | Ruimte heeft een beheerder die handmatig goedkeurt | Wacht op de resourcedelegate |

## Stappen voor de servicedesk

1. Vraag de gebruiker de afwijzing te openen. De reden staat meestal in de tekst van het antwoord van de ruimte.
2. Controleer of de gebruiker de ruimte als Ruimte heeft toegevoegd aan de uitnodiging en niet als gewone genodigde.
3. Laat een beheerder de instellingen van het ruimtepostvak bekijken:

```powershell
Connect-ExchangeOnline
Get-CalendarProcessing -Identity "ruimte-a1.01" | Format-List AutomateProcessing, AllowConflicts, BookingWindowInDays, MaximumDurationInMinutes, AllowRecurringMeetings, BookInPolicy, ResourceDelegates
```

4. Pas alleen na akkoord van de ruimtebeheerder iets aan. Een voorbeeld voor een ruimte die wederkerende reeksen moet toestaan:

```powershell
Set-CalendarProcessing -Identity "ruimte-a1.01" -AllowRecurringMeetings $true
```

## Let op

Zet AllowConflicts niet aan om een weigering weg te krijgen. Dan komen dubbele boekingen voor en lost het probleem zich niet op.

## Controle achteraf

Laat de gebruiker de uitnodiging opnieuw versturen. De ruimte moet automatisch met Geaccepteerd antwoorden en de afspraak moet in de agenda van de ruimte staan.

---
id: pst-importeren-exporteren-klassieke-outlook
title: PST-bestand importeren en exporteren in klassieke Outlook
category: servicedesk
subcategory: e-mail en agenda
description: Beschrijft de stappen, risico's en alternatieven bij het werken met PST-bestanden in klassieke Outlook.
kind: procedure
platform: Windows / klassieke Outlook voor Microsoft 365
difficulty: beginner
tech: [Outlook, PST, Exchange Online]
tags: [pst, importeren, exporteren, archief, outlook, back-up, scanpst]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers vragen soms om een PST-bestand te maken of te openen, bijvoorbeeld bij een mailboxwissel of voor oude archiefmail. Dit artikel laat zien hoe dat in klassieke Outlook gaat en welke risico's je moet noemen.

## Exporteren

1. Kies Bestand, Openen en exporteren, Importeren/exporteren.
2. Kies Exporteren naar een bestand en daarna Outlook-gegevensbestand (.pst).
3. Kies de map die je wilt exporteren en laat Submappen opnemen aanstaan.
4. Kies een opslaglocatie op de lokale schijf en eventueel een wachtwoord.

## Importeren

1. Kies Bestand, Openen en exporteren, Importeren/exporteren.
2. Kies Importeren uit een andere map of een ander bestand en daarna Outlook-gegevensbestand (.pst).
3. Selecteer het bestand en kies wat er moet gebeuren met dubbele items.
4. Kies de doelmap, bij voorkeur het eigen postvak.

Alleen kijken in oude mail kan ook zonder importeren: kies Bestand, Openen en exporteren, Outlook-gegevensbestand openen.

## Risico's

| Risico | Toelichting |
| --- | --- |
| Netwerkshare | PST-bestanden op een netwerkschijf worden door Microsoft niet ondersteund en raken sneller beschadigd |
| Geen back-up | Een PST wordt niet automatisch meegenomen in de postvakback-up |
| Synchronisatie | Een PST synchroniseert niet met andere apparaten |
| Grootte | Zeer grote bestanden worden traag en kunnen corrupt raken |

## Alternatieven

- Online archief van het postvak, indien de licentie dit toestaat.
- Een gedeelde map of OneDrive voor bijlagen in plaats van mail.
- Een beheerder laten migreren met de importfunctie van Exchange.

Bij een beschadigd bestand kan het hulpprogramma Postvak-Inbox herstellen (scanpst.exe) helpen. Maak eerst een kopie van het bestand.

## Controle achteraf

Open de doelmap en controleer het aantal items en een paar oude berichten met bijlagen. Sluit Outlook af en open het opnieuw om te zien dat het bestand zonder foutmelding laadt.

---
id: outlook-versleuteld-verzenden-purview
title: Versleutelde e-mail verzenden en openen met Microsoft Purview Message Encryption
category: servicedesk
subcategory: e-mail en agenda
description: Legt uit hoe gebruikers versleuteld mailen en hoe externe ontvangers zo'n bericht openen.
kind: procedure
platform: Microsoft 365 / Outlook
difficulty: gemiddeld
tech: [Outlook, Microsoft Purview, Exchange Online, Gevoeligheidslabels]
tags: [versleuteling, purview, vertrouwelijke mail, externe ontvanger, one-time passcode, outlook]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Microsoft Purview | https://learn.microsoft.com/purview/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms moet een gebruiker gevoelige gegevens per e-mail versturen. Met Microsoft Purview Message Encryption kan een bericht versleuteld naar interne en externe ontvangers. De servicedesk legt uit hoe de gebruiker dat doet en wat de ontvanger ziet.

## Voorwaarden

- De organisatie heeft de functie ingericht en de licentie van de gebruiker ondersteunt dit.
- De gebruiker heeft in Outlook een knop Versleutelen of een gevoeligheidslabel dat versleutelt. De naam verschilt per organisatie.

## Verzenden

1. Maak een nieuw bericht.
2. Kies op het tabblad Opties de knop Versleutelen, of kies het passende gevoeligheidslabel.
3. Kies de gewenste beperking, bijvoorbeeld alleen versleutelen of niet doorsturen.
4. Verstuur het bericht. Zet geen gevoelige gegevens in het onderwerp, want dat blijft leesbaar.

## Openen door de ontvanger

| Ontvanger | Wat gebeurt er |
| --- | --- |
| Interne gebruiker | Opent het bericht gewoon in Outlook |
| Externe met Microsoft-account of ondersteunde aanbieder | Meldt zich aan en leest het bericht in de browser |
| Overige externe ontvanger | Krijgt een bericht met een leesknop en gebruikt een eenmalige toegangscode die per e-mail komt |

Let erop dat de code vaak in de spamfolder of in quarantaine belandt, en dat hij maar beperkte tijd geldig is.

## Controle voor de beheerder

```powershell
Connect-ExchangeOnline
Test-IRMConfiguration -Sender gebruiker@voorbeeld.nl
```

Het resultaat moet een geslaagde test tonen. Bij een mislukte test is de configuratie het probleem en niet het gedrag van de gebruiker.

## Controle achteraf

Laat de gebruiker een testbericht naar een eigen extern adres sturen. Open het bericht als externe ontvanger en controleer dat het leesbaar is. Controleer ook dat doorsturen wordt geblokkeerd als je Niet doorsturen had gekozen.

---
id: grote-bestanden-delen-extern
title: Grote bestanden veilig delen met externen zonder WeTransfer
category: servicedesk
subcategory: bestanden en opslag
description: Geeft veilige, toegestane alternatieven voor het delen van grote bestanden met externe partijen.
kind: procedure
platform: Microsoft 365 / OneDrive / SharePoint
difficulty: beginner
tech: [OneDrive, SharePoint, Microsoft 365]
tags: [grote bijlage, extern delen, onedrive, sharepoint, deelkoppeling, gasttoegang, bestanden]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bijlage is te groot voor e-mail en de gebruiker wil een openbare overdrachtsdienst gebruiken. Veel organisaties staan dat niet toe, omdat bedrijfsgegevens dan buiten beheer komen. Dit artikel geeft de gebruiker een toegestane route.

## Keuzes

| Situatie | Aanpak |
| --- | --- |
| Eenmalig bestand voor één bekende ontvanger | Deelkoppeling voor specifieke personen in OneDrive |
| Samenwerking met een externe partij over langere tijd | Map in een SharePoint-site met gasttoegang |
| Zeer groot bestand of speciaal formaat | Vraag de servicedesk naar de door de organisatie goedgekeurde dienst |
| Vertrouwelijke gegevens | Specifieke personen, wachtwoordbeveiliging of versleuteling waar beschikbaar |

## Stappen voor een deelkoppeling

1. Zet het bestand in OneDrive.
2. Kies Delen en daarna het koppelingstype Specifieke personen.
3. Vul het e-mailadres van de ontvanger in en kies of bewerken is toegestaan. Zet bewerken uit als de ontvanger alleen hoeft te lezen.
4. Kies, indien beschikbaar, een vervaldatum.
5. Verstuur de uitnodiging.

De ontvanger moet zich meestal aanmelden of een code invoeren. Dat is bedoeld en maakt het delen veiliger.

## Wat het beleid kan blokkeren

- Extern delen kan op tenantniveau of per site zijn uitgezet. Dan krijgt de gebruiker een melding dat delen niet is toegestaan.
- Alleen bepaalde domeinen kunnen zijn toegestaan.
- Koppelingen kunnen een maximale geldigheid hebben.

Meld dit als wijzigingsverzoek bij de beheerder. Laat de gebruiker niet uitwijken naar een privédienst.

## Controle achteraf

Vraag de ontvanger te bevestigen dat het bestand te openen is. Controleer in het deelvenster van het bestand dat alleen de bedoelde personen toegang hebben en trek de toegang in zodra de overdracht klaar is.

---
id: onedrive-deelkoppeling-typen-uitleggen
title: Typen deelkoppelingen in OneDrive en SharePoint uitleggen: iedereen, organisatie en specifieke personen
category: servicedesk
subcategory: bestanden en opslag
description: Legt per koppelingstype uit wie toegang krijgt en wanneer je welk type kiest.
kind: reference
platform: Microsoft 365 / OneDrive / SharePoint
difficulty: beginner
tech: [OneDrive, SharePoint, Microsoft Entra ID]
tags: [deelkoppeling, onedrive, sharepoint, toegang, machtigingen, delen, iedereen]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers delen bestanden vaak met het verkeerde type koppeling. Met dit overzicht leg je uit wat elk type doet en help je bij het kiezen.

## Overzicht

| Type | Wie heeft toegang | Wanneer gebruiken |
| --- | --- | --- |
| Iedereen | Iedereen met de koppeling, ook zonder aanmelding | Alleen voor niet-gevoelige, openbare inhoud |
| Personen in de organisatie | Collega's die zich aanmelden en de koppeling hebben | Intern delen met een grotere groep |
| Personen met bestaande toegang | Alleen wie al toegang heeft | Koppeling naar een bestand sturen zonder rechten te wijzigen |
| Specifieke personen | Alleen de genoemde personen, na aanmelding of code | Standaardkeuze voor vertrouwelijke en externe ontvangers |

De beschikbare typen hangen af van het beleid van de organisatie. Een type dat ontbreekt is meestal bewust uitgezet.

## Extra instellingen

- Bewerken toestaan of alleen weergeven.
- Downloaden blokkeren, waarbij de ontvanger alleen in de browser kan kijken.
- Vervaldatum, indien beleid dit toelaat.
- Een wachtwoord, meestal alleen voor het type Iedereen.

## Veelgestelde situaties

- Een koppeling doorgestuurd naar een collega werkt niet: bij Specifieke personen werkt de koppeling alleen voor de genoemde personen.
- Een externe ontvanger krijgt geen toegang: controleer of het opgegeven adres klopt en of extern delen is toegestaan.
- Een bestand lijkt te breed gedeeld: open het deelvenster, kies Toegang beheren en stop het delen van onbekende koppelingen.

## Advies aan gebruikers

Kies altijd het kleinste type dat volstaat. Begin met Specifieke personen en ga alleen naar een ruimer type als de ontvangers onbekend zijn en de inhoud niet gevoelig is.

## Controle achteraf

Open Toegang beheren op het bestand en controleer dat de lijst met koppelingen en personen overeenkomt met wat de gebruiker bedoelde. Verwijder koppelingen die niet meer nodig zijn.

---
id: outlook-offline-adresboek-verouderd
title: Offline adresboek in Outlook verouderd: nieuwe collega niet te vinden
category: servicedesk
subcategory: e-mail en agenda
description: Verklaart de vertraging van het offline adresboek en hoe je het handmatig laat bijwerken.
kind: troubleshooting
platform: Windows / klassieke Outlook / Exchange Online
difficulty: gemiddeld
tech: [Outlook, Exchange Online, Offline adresboek, Cachemodus]
tags: [offline adresboek, oab, adreslijst, nieuwe collega, cachemodus, outlook, contactpersoon]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe collega is aangemaakt, maar niet te vinden in het adresboek van Outlook. De oorzaak is vaak dat de lokale kopie van het adresboek nog niet is bijgewerkt. Dit artikel helpt je dat vast te stellen en op te lossen.

## Oorzaak

Klassieke Outlook gebruikt in de cachemodus een offline adresboek. Dat wordt op de server periodiek opnieuw gemaakt en daarna op de achtergrond door Outlook gedownload. Er zit dus vertraging tussen het aanmaken van een account en het zichtbaar worden ervan, vaak enkele uren tot een dag.

## Diagnose

| Test | Uitkomst | Betekenis |
| --- | --- | --- |
| Zoek de persoon in Outlook op het web | Gevonden | Account bestaat, het probleem is de lokale kopie |
| Zoek de persoon in Outlook op het web | Niet gevonden | Account is niet zichtbaar in de adreslijst, verwijs naar de beheerder |
| Typ het volledige e-mailadres in een nieuw bericht | Bericht gaat door | Tijdelijk bruikbaar, adresboek volgt later |

## Handmatig bijwerken

1. Kies in Outlook het tabblad Verzenden/ontvangen.
2. Kies Groepen verzenden/ontvangen en daarna Adresboek downloaden.
3. Laat Wijzigingen sinds de laatste keer downloaden aanstaan en start de download.

Helpt dat niet, sluit dan Outlook en verwijder de lokale bestanden van het adresboek. Outlook downloadt ze bij de volgende start opnieuw.

```powershell
Remove-Item "$env:LOCALAPPDATA\Microsoft\Outlook\Offline Address Books\*" -Recurse -Force
```

Dit commando wist alleen de lokale cache van het adresboek en niet de mailbox. Controleer wel dat Outlook is afgesloten.

## Wanneer het niet de cache is

Is de persoon ook op het web niet te vinden, dan is het account mogelijk verborgen in de adreslijst of nog niet gesynchroniseerd. Dat is een taak voor de beheerder.

## Controle achteraf

Start Outlook, zoek de collega in het adresboek en stuur een testbericht. Het bericht moet zonder foutmelding worden afgeleverd.

---
id: outlook-op-het-web-terugvaloptie
title: Outlook op het web als terugvaloptie bij problemen met de desktop-app
category: servicedesk
subcategory: e-mail en agenda
description: Laat zien hoe je met de webversie vaststelt of een probleem bij de client of de mailbox ligt.
kind: troubleshooting
platform: Microsoft 365 / Outlook op het web
difficulty: beginner
tech: [Outlook, Outlook op het web, Exchange Online]
tags: [outlook op het web, owa, terugval, diagnose, mailbox, client, desktop]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als Outlook op de werkplek niet goed werkt, is de webversie de snelste test. Het postvak staat bij Microsoft en de webversie gebruikt geen lokaal profiel of lokale cache. Zo zie je meteen of het probleem bij de client of bij de mailbox of de dienst ligt.

## Werkwijze

1. Laat de gebruiker in een browser naar outlook.office.com gaan en zich aanmelden met het werkaccount.
2. Controleer of de nieuwste mail zichtbaar is, of verzenden lukt en of de agenda klopt.
3. Vergelijk het resultaat met de desktop-app.

## Uitkomsten

| Web | Desktop | Conclusie | Vervolg |
| --- | --- | --- | --- |
| Werkt | Werkt niet | Probleem zit in de client of het profiel | Outlook in de veilige modus starten, invoegtoepassingen uitzetten, nieuw profiel maken |
| Werkt niet | Werkt niet | Probleem zit bij account, mailbox of dienst | Servicestatus en accountstatus controleren, beheerder inschakelen |
| Werkt niet | Werkt | Webtoegang of browser is het probleem | Andere browser of privévenster proberen |
| Aanmelden mislukt | Wisselend | Wachtwoord, MFA of beleid voor voorwaardelijke toegang | Aanmeldproblemen volgens het diagnosepad behandelen |

## Veilige modus

```text
outlook.exe /safe
```

Voer dit uit via Windows-toets + R. Werkt Outlook dan wel, dan is meestal een invoegtoepassing de oorzaak.

## Tijdelijk doorwerken

De gebruiker kan via de webversie doorwerken terwijl de desktop-app wordt hersteld. Offline werken kan dan niet. Wijs de gebruiker erop dat opgeslagen concepten en regels uit de desktop-app niet allemaal in de webversie staan.

## Controle achteraf

Controleer na het herstel dat het aantal items in de Postvak IN van de desktop-app overeenkomt met dat van de webversie en dat een testbericht in beide aankomt.

---
id: dicteren-spraak-windows-office
title: Dicteren met spraak in Windows en Office ondersteunen
category: servicedesk
subcategory: werkplek
description: Beschrijft hoe gebruikers spraakinvoer inschakelen en veelvoorkomende microfoon- en taalproblemen oplossen.
kind: procedure
platform: Windows 11 / Microsoft 365
difficulty: beginner
tech: [Windows 11, Microsoft 365, Spraakherkenning, Microfoon]
tags: [dicteren, spraakinvoer, microfoon, win+h, word, outlook, taal]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers willen tekst inspreken in plaats van typen. Dat kan met spraakinvoer van Windows en met de functie Dicteren in Microsoft 365. Dit artikel laat zien hoe je het inschakelt en waar het vaak misgaat.

## Twee manieren

| Functie | Starten | Werkt in |
| --- | --- | --- |
| Spraakinvoer van Windows | Windows-toets + H | Bijna elk tekstveld |
| Dicteren in Microsoft 365 | Tabblad Start, knop Dicteren | Word, Outlook, OneNote en andere Office-apps |

Beide gebruiken meestal een online spraakdienst. Zonder internetverbinding of toegestane verbinding werkt dicteren dus niet.

## Inschakelen

1. Plaats de cursor in het tekstveld.
2. Druk op Windows-toets + H, of kies Dicteren in de Office-app.
3. Wacht tot de microfoonknop actief is en begin met praten.
4. Stop met dezelfde toets of door op de microfoonknop te klikken.

## Problemen oplossen

| Symptoom | Controle |
| --- | --- |
| Geen reactie op spraak | Microfoon aanwezig, niet gedempt en gekozen als invoerapparaat |
| Melding over toegang | Instellingen, Privacy en beveiliging, Microfoon: toegang voor apps toestaan |
| Verkeerde taal | Dicteertaal in de Office-app en spraaktaal in Windows instellen op Nederlands |
| Veel fouten | Headset gebruiken in plaats van de laptopmicrofoon, rustige omgeving |
| Knop Dicteren ontbreekt | Controleer licentie, versie van Office en of de dienst is toegestaan |

In de Windows-instellingen vind je de taal onder Tijd en taal, Spraak.

## Privacy en beleid

Spraak gaat naar een online dienst. Laat de gebruiker geen gevoelige gegevens dicteren als het beleid dat niet toestaat en pas het gebruik niet aan zonder dat beleid te raadplegen.

## Controle achteraf

Laat de gebruiker een korte zin dicteren in Word en in een ander programma. De tekst moet in het Nederlands en zonder nodeloze fouten verschijnen.

---
id: universal-print-printer-toevoegen
title: Printer toevoegen via Universal Print op een Windows-werkplek
category: servicedesk
subcategory: printen
description: Legt uit hoe gebruikers een cloudprinter vinden en toevoegen en wat te doen als die ontbreekt.
kind: procedure
platform: Windows 11 / Universal Print / Microsoft Entra ID
difficulty: gemiddeld
tech: [Universal Print, Windows 11, Microsoft Entra ID]
tags: [universal print, cloudprinter, printer toevoegen, afdrukken, entra id, printers]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Universal Print | https://learn.microsoft.com/universal-print/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Universal Print is een cloudafdrukdienst van Microsoft. De gebruiker voegt een gedeelde printer toe zonder eigen printserver. Dit artikel laat zien hoe dat gaat en wat je controleert als de printer niet verschijnt.

## Voorwaarden

- De organisatie gebruikt Universal Print en de gebruiker heeft de bijbehorende licentie.
- De printer is geregistreerd en gedeeld met de gebruiker of een groep waarvan de gebruiker lid is.
- De werkplek is met het werkaccount aangemeld via Entra ID.

## Printer toevoegen

1. Open Instellingen, Bluetooth en apparaten, Printers en scanners.
2. Kies Apparaat toevoegen.
3. Wacht tot de lijst met printers verschijnt en kies de gewenste printer.
4. Kies Apparaat toevoegen bij die printer en wacht tot de installatie klaar is.
5. Druk een testpagina af.

Printers van de organisatie kunnen op deze manier verschijnen met de naam van de gedeelde printer. De exacte weergave hangt af van de Windows-versie.

## Printer ontbreekt

| Oorzaak | Controle |
| --- | --- |
| Printer niet gedeeld met de gebruiker | Beheerder controleert de deelinstellingen in de portal van Universal Print |
| Geen licentie | Licentie voor de gebruiker controleren |
| Verkeerd account | Controleer dat het werkaccount in Windows is toegevoegd |
| Netwerk of proxy | Controleer internettoegang naar de dienst |
| Printer offline | Controleer de status in de portal en de verbinding van de printer of connector |

## Afdrukken lukt niet

Bekijk de afdrukwachtrij, verwijder vastgelopen opdrachten en probeer opnieuw. Verwijder de printer en voeg hem opnieuw toe als de wachtrij niet vrijkomt.

## Controle achteraf

De testpagina moet op de gekozen printer verschijnen. Controleer ook dat de printer na afmelden en opnieuw aanmelden nog in de lijst staat.

---
id: labelprinter-dymo-zebra-problemen
title: Labelprinter (Dymo, Zebra) drukt verkeerd of niet af
category: servicedesk
subcategory: printen
description: Geeft een diagnosepad voor labelformaat, driver, kalibratie en verschoven afdrukken.
kind: troubleshooting
platform: Windows 10/11 / labelprinters
difficulty: gemiddeld
tech: [Dymo, Zebra, Printerdriver, Windows 11]
tags: [labelprinter, dymo, zebra, kalibratie, labelformaat, driver, afdrukken]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Dymo en Zebra | https://www.dymo.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Labelprinters printen vaak verschoven, leeg of op het verkeerde formaat. Meestal ligt dat aan het ingestelde papierformaat, de driver of de kalibratie van de rol. Dit artikel geeft een vaste volgorde om het te onderzoeken.

## Diagnosepad

| Symptoom | Waarschijnlijke oorzaak | Actie |
| --- | --- | --- |
| Afdruk verschoven of over twee labels | Verkeerd labelformaat of kalibratie | Formaat in de driver en het programma gelijk zetten, rol kalibreren |
| Printer voert labels door zonder af te drukken | Verkeerd mediatype of sensor | Controleer type rol (labels met tussenruimte of continu) |
| Afdruk is te klein of afgesneden | Schaling in het printvenster | Afdrukken op 100 procent, geen aanpassen aan pagina |
| Geen reactie | Driver, USB of wachtrij | Kabel, poort en afdrukwachtrij controleren |
| Rol wordt niet herkend | Rol niet door de printer ondersteund | Gebruik originele of goedgekeurde rol volgens de handleiding |

## Stappen

1. Controleer de rol: juiste maat, goed geplaatst, sensor schoon.
2. Open Printers en scanners in Windows en kijk of de printer online is.
3. Open de printervoorkeuren en stel het papierformaat in op het formaat van de rol.
4. Zet in het printvenster van het programma de schaling op werkelijke grootte.
5. Kalibreer de rol volgens de handleiding van de fabrikant. Bij Zebra-printers meet dit de afstand tussen labels, bij Dymo gaat het vaak om de herkenning van de rol.
6. Vernieuw de driver via de website van de fabrikant als het probleem blijft.

Als de wachtrij vastzit, herstart je de afdrukservice vanuit een opdrachtprompt met beheerdersrechten:

```text
net stop spooler
net start spooler
```

Dit stopt kort alle printopdrachten op deze computer.

## Let op

Gebruik in een label-sjabloon hetzelfde formaat als de rol. Een sjabloon voor een ander formaat veroorzaakt bijna altijd verschuiving.

## Controle achteraf

Druk drie labels achter elkaar af en controleer dat de tekst steeds op dezelfde plek staat en dat de labels netjes worden uitgevoerd.
