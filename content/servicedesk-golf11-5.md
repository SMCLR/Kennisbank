---
id: microsoft-forms-delen-antwoorden
title: Microsoft Forms: formulier delen, antwoorden exporteren en samenwerken
category: servicedesk
subcategory: microsoft 365
description: Legt uit hoe gebruikers formulieren delen, mede-eigenaars toevoegen en antwoorden naar Excel halen.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Forms, Excel, Microsoft 365]
tags: [Forms, formulier delen, antwoorden, Excel-export, samenwerken]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers vragen regelmatig waarom collega's een formulier niet kunnen invullen, waarom ze zelf geen antwoorden zien of hoe ze de resultaten in Excel krijgen. Dit artikel helpt je die drie vragen snel te beantwoorden.

## Delen: wie mag invullen

Het delen van een formulier gebeurt via de knop **Verzenden en samenwerken** (of **Delen**) boven in het formulier. Daar kies je wie mag antwoorden.

| Instelling | Wie kan invullen | Typisch probleem |
| --- | --- | --- |
| Iedereen met de koppeling kan antwoorden | Ook externen, zonder aanmelding | Beheerder kan externe antwoorden uitgeschakeld hebben |
| Alleen personen in mijn organisatie | Iedereen met een werk- of schoolaccount van de organisatie | Externe ontvangers krijgen een aanmeldscherm |
| Bepaalde personen of groepen | Alleen de genoemde personen | Ontvanger meldt zich aan met een ander account |

## Samenwerken: mede-eigenaars

Alleen de eigenaar kan het formulier beheren. Wil een collega ook de antwoorden beheren, dan deel je het formulier voor samenwerking. Een formulier dat in een Teams-team of Microsoft 365-groep is gemaakt, is automatisch beschikbaar voor de groepsleden. Is de eigenaar vertrokken, dan moet een beheerder of een mede-eigenaar de inhoud overnemen; een formulier van een verwijderd account is vaak niet meer te herstellen.

## Antwoorden exporteren

1. Open het formulier en kies het tabblad **Antwoorden**.
2. Kies **Openen in Excel**. Er wordt een werkmap gedownload.
3. Controleer de kolommen: elke vraag is een kolom, elke rij is een inzending.

Het gedownloade bestand is een momentopname. Nieuwe antwoorden verschijnen niet vanzelf; exporteer opnieuw of laat de gebruiker een live koppeling met Excel opzetten als die optie beschikbaar is.

## Veelvoorkomende oorzaken

- Gebruiker ziet geen antwoorden: hij is geen eigenaar maar alleen invuller.
- Antwoorden zijn anoniem: dan staat er geen naam in de export.
- Het formulier accepteert geen antwoorden meer: controleer de instelling voor einddatum of **Accepteert antwoorden**.

## Controle achteraf

- De testpersoon kan het formulier openen met de gekozen doelgroep.
- Een testantwoord staat in de export.
- Alle benodigde beheerders zijn eigenaar of mede-eigenaar.
---
id: teams-team-zonder-eigenaar
title: Teams-team zonder eigenaar na vertrek van een medewerker
category: servicedesk
subcategory: microsoft 365
description: Beschrijft hoe je een nieuwe eigenaar laat aanwijzen zodat het team beheerbaar blijft.
kind: procedure
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft 365, PowerShell]
tags: [Teams, eigenaar, team beheer, vertrek medewerker, Microsoft 365-groep]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als de enige eigenaar van een team vertrekt, kan niemand meer leden toevoegen, kanalen beheren of instellingen wijzigen. Het team zelf blijft werken. Dit artikel laat zien hoe je dit herkent en herstelt.

## Herkennen

| Symptoom | Betekenis |
| --- | --- |
| Gebruiker mist de optie om leden toe te voegen | Hij is lid, geen eigenaar |
| Team toont geen eigenaren onder Teams beheren | Het team is ownerloos |
| Eigenaarsaccount is uitgeschakeld of verwijderd | Rol is vervallen |

## Oplossen met het Teams-beheercentrum

Dit kan alleen een beheerder met de juiste Teams-rol.

1. Open het Teams-beheercentrum en ga naar **Teams > Teams beheren**.
2. Zoek het team en open het.
3. Kies het tabblad **Leden**.
4. Selecteer de gewenste persoon en wijzig de rol naar **Eigenaar**.

De gewenste eigenaar moet al lid zijn. Is dat niet zo, voeg die persoon dan eerst als lid toe.

## Oplossen met PowerShell

```powershell
Connect-MicrosoftTeams
Get-Team -DisplayName "Projectteam Verkoop"
Add-TeamUser -GroupId <GroupId> -User naam@bedrijf.nl -Role Owner
```

Vervang de naam, het GroupId en het adres door de eigen waarden. Een team is gekoppeld aan een Microsoft 365-groep; de eigenaar van het team is ook eigenaar van die groep.

## Afspraken

Vraag de afdeling wie de eigenaar wordt voordat je iemand aanwijst. Wijs liever twee eigenaren per team aan, zodat vertrek van één persoon het beheer niet blokkeert. Neem dit op in de offboardingchecklist.

## Controle achteraf

- Het team toont minstens één actieve eigenaar.
- De nieuwe eigenaar kan leden toevoegen en kanalen beheren.
- Het ticket noemt wie de eigenaar is geworden en wie dat heeft goedgekeurd.
---
id: teams-app-toevoegen-geblokkeerd
title: Teams-app toevoegen lukt niet door app-machtigingsbeleid
category: servicedesk
subcategory: microsoft 365
description: Verklaart waarom apps geblokkeerd zijn en hoe een gebruiker een app laat beoordelen.
kind: troubleshooting
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft 365, PowerShell]
tags: [Teams apps, app-machtigingsbeleid, geblokkeerde app, beheerdersgoedkeuring, beleid]
wp: [B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker wil een app aan Teams toevoegen, maar de app ontbreekt, is grijs of wordt geblokkeerd gemeld. Meestal is dat bedoeld gedrag door beleid van de organisatie. Je bepaalt wat je zelf kunt doen en wanneer de beheerder nodig is.

## Mogelijke oorzaken

| Oorzaak | Kenmerk |
| --- | --- |
| App-machtigingsbeleid blokkeert de app | App staat niet in de winkel of meldt dat de beheerder haar heeft geblokkeerd |
| Beleid is niet aan de gebruiker toegewezen | Collega met ander beleid ziet de app wel |
| App is organisatiebreed uitgeschakeld | Niemand kan haar toevoegen |
| Apps van derden zijn niet toegestaan | Alleen apps van Microsoft zichtbaar |
| App vraagt toestemming die alleen een beheerder mag geven | Melding over beheerdersgoedkeuring |

## Aanpak servicedesk

1. Noteer de naam van de app en de gewenste toepassing.
2. Vraag of een collega met dezelfde functie de app wel kan toevoegen.
3. Is dat zo, dan verschilt het toegewezen beleid. Escaleer naar de Teams-beheerder.
4. Gebruik geen omweg zoals het uploaden van een eigen appbestand; dat valt ook onder beleid en omzeilt de beoordeling.

## Voor de beheerder

Het beleid staat in het Teams-beheercentrum onder **Teams-apps > Machtigingsbeleid**. Controleer welk beleid de gebruiker heeft:

```powershell
Get-CsOnlineUser -Identity naam@bedrijf.nl | Select-Object TeamsAppPermissionPolicy
```

Een leeg veld betekent dat het globale standaardbeleid geldt. De beoordeling van een app omvat doorgaans privacy, gegevensopslag en wie er toegang tot krijgt.

## Wat zeg je tegen de gebruiker

Leg uit dat de app beoordeeld moet worden en geef een realistische doorlooptijd volgens het interne proces. Vraag om een korte zakelijke reden.

## Controle achteraf

- De beheerder heeft de aanvraag beoordeeld en het besluit staat in het ticket.
- Is de app toegestaan, dan ziet de gebruiker haar na afmelden en opnieuw aanmelden in Teams.
- Het beleid is aan de juiste groep toegewezen.
---
id: teams-berichten-verdwenen-bewaarbeleid
title: Verdwenen Teams-berichten verklaren door bewaarbeleid
category: servicedesk
subcategory: microsoft 365
description: Legt uit hoe bewaar- en verwijderbeleid chatberichten laat verdwijnen en wat de servicedesk kan nagaan.
kind: concept
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft Purview, Microsoft 365]
tags: [Teams chat, bewaarbeleid, retentie, verdwenen berichten, Purview]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden dat oude chatberichten of kanaalberichten zijn verdwenen. Dit hoeft geen storing te zijn. Veel organisaties hanteren een bewaar- of verwijderbeleid. Je legt uit wat er gebeurd kan zijn en wat je wel en niet kunt nagaan.

## Mogelijke oorzaken

| Oorzaak | Toelichting |
| --- | --- |
| Verwijderbeleid voor chats | Berichten worden na een ingestelde periode automatisch verwijderd |
| Beleid voor kanaalberichten | Kan afwijken van het beleid voor persoonlijke chats |
| Gebruiker of afzender verwijderde het bericht | Alleen de afzender kan eigen berichten verwijderen |
| Gesprek is verborgen | Chat staat niet meer in de lijst maar is er nog wel |
| Weergavefilter of zoekfout | Bericht is wel aanwezig |

## Wat de servicedesk kan nagaan

1. Vraag om de naam van de chat, de datum van het laatste bericht en wie erbij betrokken was.
2. Zoek de chat via het zoekvak; controleer of hij verborgen is.
3. Vraag de gebruiker de berichten van collega's in dezelfde chat te bekijken. Ontbreken ze daar ook, dan wijst dat op beleid.
4. Vraag de beheerder of er een bewaarbeleid voor Teams geldt en welke periode daarin staat.

## Beperkingen

Beleid wordt beheerd in Microsoft Purview door een compliancebeheerder. De servicedesk past dit niet aan en belooft geen herstel. Een beleid wijzigen is een besluit van de organisatie, bijvoorbeeld om juridische redenen. Een wijziging werkt bovendien pas na enige tijd door.

Berichten die vrijwel direct door beleid zijn verwijderd, kunnen soms nog worden teruggehaald door de beheerder met compliancetools, afhankelijk van beleid en rechten. Vraag dit altijd na bij de beheerder.

## Advies aan de gebruiker

Sla belangrijke afspraken en besluiten op in een document of ticket, niet alleen in een chat.

## Controle achteraf

- De oorzaak is vastgelegd: beleid, verwijderd door afzender, of verborgen chat.
- De gebruiker weet welke bewaartermijn geldt.
- Is er een beheerdersvraag gesteld, dan staat het antwoord in het ticket.
---
id: word-wijzigingen-bijhouden-opmerkingen
title: Word: Wijzigingen bijhouden en opmerkingen verdwijnen of worden niet getoond
category: servicedesk
subcategory: office
description: Helpt problemen met weergave en accepteren van revisies en opmerkingen in Word op te lossen.
kind: troubleshooting
platform: Microsoft Word
difficulty: beginner
tech: [Microsoft Word, Microsoft 365]
tags: [Word, wijzigingen bijhouden, opmerkingen, revisies, weergave]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker ziet geen wijzigingen of opmerkingen in een document, terwijl een collega die wel heeft gemaakt. Meestal staat een weergave anders ingesteld; het document is zelden beschadigd.

## Eerst controleren

| Controle | Waar |
| --- | --- |
| Is het bijhouden aan? | Tabblad **Controleren**, knop **Wijzigingen bijhouden** |
| Welke weergave? | Tabblad **Controleren**, keuze bij weergave voor beoordeling |
| Welke soorten markeringen? | **Markeringen weergeven** |
| Is het document beveiligd? | **Bewerking beperken** |

## Oplossen

1. **Weergave**: kies **Alle markeringen**. Bij **Geen markeringen** of **Origineel** zijn wijzigingen verborgen, maar niet verwijderd.
2. **Soorten markeringen**: open **Markeringen weergeven** en vink opmerkingen, invoegingen en verwijderingen aan. Controleer ook **Specifieke personen**, want hiermee filter je op auteur.
3. **Beoordelingsvenster**: open het venster om alle wijzigingen op een rij te zien.
4. **Beveiliging**: heeft de eigenaar het bijhouden vergrendeld, dan kan de gebruiker het niet zelf uitzetten. Hij heeft het wachtwoord of de eigenaar nodig.

## Accepteren en weigeren

Gebruik **Accepteren** en **Weigeren** op het tabblad **Controleren**. Let op: **Alle wijzigingen accepteren** verwerkt alles ineens, ook wijzigingen van anderen die nog besproken moeten worden. Maak eerst een kopie van het bestand.

## Opmerkingen die ontbreken

- De gebruiker werkt in een oudere versie of in een voorbeeldweergave waar opmerkingen niet getoond worden. Open het bestand in de desktop-app.
- Het document is als PDF of platte tekst opgeslagen; daarbij gaan markeringen soms verloren.
- Opmerkingen staan verborgen door **Geen markeringen**.

## Controle achteraf

- Met **Alle markeringen** ziet de gebruiker de opmerkingen en wijzigingen van collega's.
- Er is een kopie van het origineel bewaard vóór het accepteren.
- Het bestand wordt opgeslagen in een formaat dat markeringen behoudt, zoals .docx.
---
id: word-afdruk-samenvoegen-excel
title: Afdruk samenvoegen in Word met een Excel-adreslijst ondersteunen
category: servicedesk
subcategory: office
description: Behandelt de stappen en veelgemaakte fouten bij afdruk samenvoegen, zoals datum- en getalnotatie.
kind: procedure
platform: Microsoft Word, Microsoft Excel
difficulty: gemiddeld
tech: [Microsoft Word, Microsoft Excel]
tags: [afdruk samenvoegen, mail merge, Excel, brieven, veldcodes]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers maken brieven, etiketten of e-mails met gegevens uit Excel. De stappen zijn eenvoudig, maar de opmaak van data en getallen gaat vaak mis. Dit artikel helpt je bij begeleiding.

## Voorbereiding in Excel

- De eerste rij bevat unieke kolomkoppen, zonder samengevoegde cellen.
- Eén rij is één ontvanger; geen lege rijen of tussenkoppen.
- Sluit het Excel-bestand voordat je in Word koppelt.
- Zet kolommen met postcodes of nummers met voorloopnullen als tekst.

## Stappen in Word

1. Open het tabblad **Verzendlijsten** en kies **Afdruk samenvoegen starten**, bijvoorbeeld **Brieven**.
2. Kies **Ontvangers selecteren > Bestaande lijst gebruiken** en selecteer het Excel-bestand en het werkblad.
3. Plaats de cursor in de brief en kies **Veld voor samenvoegen invoegen**.
4. Gebruik **Voorbeeld van resultaten** om per ontvanger te controleren.
5. Kies **Voltooien en samenvoegen**.

## Veelgemaakte fouten

| Probleem | Oorzaak | Oplossing |
| --- | --- | --- |
| Datum verschijnt als 45123 of in Amerikaanse notatie | Word neemt de onderliggende waarde over | Veldcode met schakelaar gebruiken |
| Bedrag toont veel decimalen | Opmaak uit Excel wordt niet overgenomen | Veldcode met schakelaar gebruiken |
| Voorloopnul verdwijnt | Cel was een getal | Kolom in Excel als tekst opmaken |
| Verkeerd werkblad | Bij koppelen niet gecontroleerd | Opnieuw koppelen |

Druk **Alt+F9** om veldcodes te tonen en pas ze aan:

```text
{ MERGEFIELD Datum \@ "d MMMM yyyy" }
{ MERGEFIELD Bedrag \# "#.##0,00" }
```

Het formaat voor getallen volgt de Nederlandse regionale instelling; test dit altijd met een voorbeeld.

## Controle achteraf

- Het voorbeeld toont data en bedragen zoals bedoeld.
- Het aantal samengevoegde documenten komt overeen met het aantal rijen in Excel.
- Het hoofddocument is los opgeslagen, zodat het later opnieuw bruikbaar is.
---
id: gevoeligheidslabel-blokkeert-document
title: Document of e-mail met gevoeligheidslabel opent niet: servicedesk-diagnose
category: servicedesk
subcategory: office
description: Geeft een diagnosepad wanneer een label openen, doorsturen of printen blokkeert.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Purview, Microsoft Office, Outlook]
tags: [gevoeligheidslabel, versleuteling, Purview, toegang geweigerd, doorsturen]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gevoeligheidslabels classificeren documenten en e-mails. Sommige labels versleutelen de inhoud en beperken wat een gebruiker mag doen. Een geweigerde toegang is dan vaak het beleid dat werkt zoals bedoeld. Je bepaalt of het een fout of een bewuste beperking is.

## Diagnose

| Vraag | Waarom |
| --- | --- |
| Welk label staat op het bestand? | Zie de labelnaam in de balk of via de knop **Gevoeligheid** |
| Met welk account is het geopend? | Rechten gelden per account, niet per apparaat |
| Is de ontvanger intern of extern? | Externen hebben alleen toegang als ze zijn toegevoegd |
| Wat lukt niet: openen, bewerken, doorsturen, printen? | Rechten worden afzonderlijk toegekend |
| Is de Office-versie ondersteund? | Oudere of afwijkende apps kunnen versleutelde inhoud niet openen |

## Aanpak

1. Controleer dat de gebruiker is aangemeld in Office met het werkaccount.
2. Vraag de afzender of de gebruiker rechten op het label heeft gekregen. Rechten kunnen zijn beperkt tot bepaalde personen of groepen.
3. Test of de gebruiker het bestand in de webversie van Office kan openen.
4. Lukt openen wel maar doorsturen niet, dan staat er een beperking zoals Niet doorsturen. Dat is bedoeld gedrag.
5. Staat het label verkeerd, dan wijzigt alleen de eigenaar of iemand met de rechten het label. De servicedesk verwijdert een label niet zelf.

## Wat je niet doet

Haal geen versleuteling weg en kopieer geen inhoud naar een ander bestand om een beperking te omzeilen. Dat schendt het beleid en kan een beveiligingsincident zijn.

## Escaleren

Geef de beveiligings- of Purview-beheerder door: labelnaam, account, app en versie, tijdstip en exacte melding. Een beheerder kan nagaan welke rechten gelden.

## Controle achteraf

- De oorzaak is vastgelegd: ontbrekend recht, verkeerd account, versie of bedoelde beperking.
- De gebruiker heeft alleen de rechten gekregen die de eigenaar goedkeurde.
- Er is geen beperking omzeild.
---
id: outlook-bericht-terughalen-recall
title: Outlook-bericht terughalen: hoe recall werkt en waarom het vaak mislukt
category: servicedesk
subcategory: e-mail en agenda
description: Verklaart de voorwaarden voor terughalen en wat je de gebruiker realistisch belooft.
kind: concept
platform: Microsoft Outlook, Exchange Online
difficulty: beginner
tech: [Outlook, Exchange Online]
tags: [Outlook, bericht terughalen, recall, uitstellen, verzonden mail]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers bellen vaak direct na het versturen van een mail naar de verkeerde ontvanger. Terughalen werkt maar onder voorwaarden. Beloof dus niets, maar help wel snel.

## Voorwaarden voor terughalen

| Voorwaarde | Gevolg als niet voldaan |
| --- | --- |
| Ontvanger zit in dezelfde organisatie | Externe ontvangers kunnen niet worden bereikt |
| Bericht is nog niet geopend | Is het al gelezen, dan mislukt het terughalen |
| Ontvanger gebruikt een ondersteunde Outlook-versie | Andere apps negeren het verzoek |
| Bericht staat nog in Postvak IN | Is het door een regel verplaatst, dan werkt het niet |
| Het is geen gedeeld of gecombineerd postvak met afwijkend gedrag | Resultaat onzeker |

Ondersteuning verschilt per Outlook-versie. Controleer bij twijfel de actuele documentatie van Microsoft.

## Terughalen in het klassieke Outlook

1. Open de map **Verzonden items** en dubbelklik op het bericht.
2. Kies **Bestand > Info > Berichten opnieuw verzenden of terughalen**.
3. Kies **Dit bericht terughalen** en bepaal of je het wilt vervangen.

De ontvanger kan een melding over het terughalen zien. Bij een mislukte poging heeft hij het origineel nog.

## Wat zeg je tegen de gebruiker

- Er is geen garantie. Bij een externe ontvanger is terughalen niet mogelijk.
- Bevat de mail persoonsgegevens of vertrouwelijke bijlagen, dan meld je het als datalek volgens de interne procedure.
- Een terughaalverzoek kan juist aandacht trekken naar het bericht.

## Voorkomen met een vertraagde verzending

Een regel kan verzonden berichten enkele minuten vasthouden: **Regels beheren > Nieuwe regel > Regel toepassen op berichten die ik verzend**, met de actie voor uitstellen met een aantal minuten (maximaal 120).

## Controle achteraf

- Het resultaat van de poging is genoteerd.
- Bij gevoelige gegevens is de privacyfunctionaris of beveiliging ingelicht.
- De gebruiker weet hoe hij een vertraging kan instellen.
---
id: outlook-gefilterd-postvak-focused-inbox
title: Gefilterd Postvak IN (Focused Inbox) uitleggen en uitzetten
category: servicedesk
subcategory: e-mail en agenda
description: Legt uit waarom mail onder Overige belandt en hoe gebruikers dit sorteren of uitschakelen.
kind: procedure
platform: Microsoft Outlook, Exchange Online
difficulty: beginner
tech: [Outlook, Exchange Online, PowerShell]
tags: [Focused Inbox, Gefilterd Postvak IN, Overige, e-mail sorteren, Outlook]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat mail ontbreekt. Vaak staat die onder het tabblad **Overige** van het gefilterde Postvak IN. Het bericht is dan niet kwijt, maar anders gesorteerd.

## Hoe het werkt

Het gefilterde Postvak IN splitst binnenkomende mail in twee tabbladen:

| Tabblad | Inhoud |
| --- | --- |
| Gefilterd | Berichten die Outlook belangrijk acht |
| Overige | De rest, zoals nieuwsbrieven en geautomatiseerde mail |

Outlook leert van het gedrag van de gebruiker. Verplaatst hij berichten, dan past de sortering zich aan.

## Berichten sorteren

1. Klik met rechts op het bericht.
2. Kies **Verplaatsen naar Overige** of **Verplaatsen naar Gefilterd**.
3. Kies zo nodig **Altijd verplaatsen naar Gefilterd** voor die afzender.

## Zelf uitzetten

- Klassiek Outlook: tabblad **Weergave**, knop **Gefilterd Postvak IN weergeven** uitzetten.
- Outlook op het web: **Instellingen**, **E-mail**, onderdeel **Indeling**, keuze voor het gefilterde Postvak IN aanpassen.

Na het uitzetten staat alle mail weer in één lijst. De menunamen kunnen per versie verschillen.

## Voor de beheerder

Een beheerder kan het gedrag per postvak instellen met Exchange Online PowerShell:

```powershell
Get-FocusedInbox -Identity naam@bedrijf.nl
Set-FocusedInbox -Identity naam@bedrijf.nl -FocusedInboxOn $false
```

Dit werkt voor één postvak; de gebruiker kan het later weer zelf aanzetten.

## Als mail echt ontbreekt

Controleer ook **Ongewenste e-mail**, regels voor het verplaatsen en de zoekfunctie in alle mappen. Gaat het om één afzender, kijk dan naar blokkeerlijsten en berichtherleiding in de beheerportal.

## Controle achteraf

- De gebruiker heeft het bericht gevonden of weet waar hij moet zoeken.
- De gewenste weergave is ingesteld en blijft na herstarten van Outlook behouden.
- Afzenders die belangrijk zijn, staan op Gefilterd.
---
id: send-as-send-on-behalf-uitleggen
title: Verzenden als versus verzenden namens uitleggen bij gedeelde mailboxen
category: servicedesk
subcategory: e-mail en agenda
description: Legt het verschil tussen beide rechten uit en hoe dit in de afzender zichtbaar wordt.
kind: reference
platform: Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Outlook]
tags: [gedeelde mailbox, verzenden als, verzenden namens, Exchange, machtigingen]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers die vanuit een gedeelde mailbox mailen, vragen waarom de ontvanger hun naam wel of niet ziet. Dat hangt af van het recht dat de beheerder heeft toegekend.

## Verschil

| Recht | Wat de ontvanger ziet | Gebruik |
| --- | --- | --- |
| Verzenden als | Alleen de gedeelde mailbox, bijvoorbeeld Helpdesk | Mail moet van de afdeling lijken te komen |
| Verzenden namens | Gebruiker namens Helpdesk | Herkomst moet zichtbaar blijven |
| Volledige toegang | Geen verzendrecht | Alleen lezen en beheren van de mailbox |

Volledige toegang geeft dus niet automatisch het recht om te verzenden.

## Rechten controleren en toekennen

```powershell
Get-RecipientPermission -Identity helpdesk@bedrijf.nl
(Get-Mailbox -Identity helpdesk@bedrijf.nl).GrantSendOnBehalfTo
```

Rechten toekennen:

```powershell
Add-RecipientPermission -Identity helpdesk@bedrijf.nl -Trustee naam@bedrijf.nl -AccessRights SendAs
Set-Mailbox -Identity helpdesk@bedrijf.nl -GrantSendOnBehalfTo @{add="naam@bedrijf.nl"}
```

Kies per persoon één van beide, afhankelijk van wat de afdeling wil. Een nieuw recht kan enige tijd duren voordat het in Outlook werkt.

## Afzender kiezen in Outlook

Open een nieuw bericht, zet het veld **Van** aan via **Opties** en kies de gedeelde mailbox. Staat het veld niet in de lijst, typ dan het adres handmatig in.

## Verzonden items

Standaard komt een verzonden bericht in de map van de gebruiker, niet in die van de gedeelde mailbox. Een beheerder kan dit wijzigen:

```powershell
Set-Mailbox -Identity helpdesk@bedrijf.nl -MessageCopyForSentAsEnabled $true -MessageCopyForSendOnBehalfEnabled $true
```

## Controle achteraf

- Een testmail toont de verwachte afzender bij de ontvanger.
- Het recht staat op de juiste personen en niet op meer dan nodig.
- Het ticket noemt wie het recht heeft goedgekeurd.
