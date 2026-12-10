---
id: sd-word-automatisch-herstellen-niet-opgeslagen
title: Niet-opgeslagen Word-document terugvinden via AutoHerstel en OneDrive-versies
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Herstel verloren of niet-opgeslagen wijzigingen in Microsoft Word via AutoHerstel, niet-opgeslagen bestanden en OneDrive-versiegeschiedenis.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft Word, OneDrive, Windows 11]
tags: [Word, AutoHerstel, niet opgeslagen, document kwijt, versiegeschiedenis, OneDrive, asd-bestand, gegevensherstel, crash, Office]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-word-sjabloon-normal-dotm-herstellen, servicedesk-office-addin-crash-herstelprocedure, sd-word-opmaak-verspringt-stijlen-opsomming]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Microsoft Word onverwacht afsluit, een laptop opnieuw opstart voor updates of een gebruiker per ongeluk op **Niet opslaan** klikt, ontstaat vaak direct paniek. Met deze werkinstructie zoek je systematisch op alle plekken waar Word en Microsoft 365 tijdelijke herstelbestanden of eerdere versies bewaren, zodat werkverlies tot een minimum beperkt blijft.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Document gesloten zonder op te slaan (nog nooit eerder opgeslagen) | Tijdelijk `.asd`-bestand staat nog in de map `UnsavedFiles` | Open `Bestand > Info > Document beheren > Niet-opgeslagen documenten herstellen` |
| Word is gecrasht tijdens het typen van een lokaal bestand | AutoHerstel-snapshot staat in `%APPDATA%\Microsoft\Word` | Herstart Word en controleer het deelvenster **Documentherstel** aan de linkerkant |
| Laatste wijzigingen ontbreken in een OneDrive- of SharePoint-document | Synchronisatie stond gepauzeerd of eerdere versie werd overschreven | Controleer **Versiegeschiedenis** in Word of via de OneDrive/SharePoint-webinterface |
| Gebruiker ziet alleen een leeg of verouderd bestand na openen vanuit e-mailbijlage | Bestand is direct vanuit Outlook geopend in de tijdelijke map en niet verplaatst | Zoek in tijdelijke Outlook/Office-herstelmap en sla het document daarna lokaal of in OneDrive op |

## Stappenplan

1. Vraag de gebruiker om Word **niet** herhaaldelijk te sluiten en geen schijfopruiming te starten voordat het herstel is geprobeerd.
2. Open Word en ga naar **Bestand > Info > Document beheren > Niet-opgeslagen documenten herstellen**. Selecteer het meest recente `.asd`-bestand en sla dit direct op via **Opslaan als** op een vaste locatie.
3. Controleer bij een bestand dat al in OneDrive of SharePoint staat de **Versiegeschiedenis** via **Bestand > Info > Versiegeschiedenis** (of in de browser via de drie puntjes naast het bestand > **Versiegeschiedenis**).
4. Vind je het bestand niet via het menu in Word, doorzoek dan de lokale AutoHerstel-mappen met onderstaand PowerShell-commando op de werkplek van de gebruiker.

```powershell safe
Get-ChildItem -Path "$env:APPDATA\Microsoft\Word", "$env:LOCALAPPDATA\Microsoft\Office\UnsavedFiles" -Include *.asd, *.wbk, *.docx -Recurse -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object Name, LastWriteTime, Length, FullName
```

5. Open een gevonden `.asd`-bestand vanuit Word via **Bestand > Openen > Bladeren** en kies rechtsonder bij bestandstype **Alle bestanden (*.*)**.
6. Controleer tot slot via **Bestand > Opties > Opslaan** of **AutoHerstel-gegevens opslaan elke 10 minuten** en **De laatst automatisch herstelde versie behouden als ik afsluit zonder op te slaan** zijn ingeschakeld.

## Voorbeeld

```text output
Name                                  LastWriteTime       Length FullName
----                                  -------------       ------ --------
Jaarplan_2026((Unsaved-308412)).asd   09-12-2026 14:22     84210 C:\Users\mdevries\AppData\Local\Microsoft\Office\UnsavedFiles\Jaarplan_2026((Unsaved-308412)).asd
AutoHerstel van Notulen.asd           09-12-2026 11:05     41920 C:\Users\mdevries\AppData\Roaming\Microsoft\Word\AutoHerstel van Notulen.asd

Ticketnotitie:
- Niet-opgeslagen versie van 14:22 teruggevonden in UnsavedFiles.
- Geopend in Word en opgeslagen in OneDrive (Documenten\Jaarplannen).
- Automatisch opslaan geactiveerd en uitgelegd aan gebruiker.
```

## Veelvoorkomende fouten

- **Opnieuw opstarten of profiel opschonen vóór controle**: Tijdelijke herstelbestanden in `UnsavedFiles` of `%TEMP%` kunnen na herstart of opruimtaken verdwijnen.
- **Alleen op `.docx` zoeken**: AutoHerstel-bestanden hebben standaard de extensie `.asd` of `.wbk` en worden over het hoofd gezien als het zoekfilter op Word-documenten blijft staan.
- **Rechtstreeks vanuit Outlook bewerken**: Gebruikers openen een bijlage, typen urenlang en klikken op Opslaan zonder te beseffen dat het bestand in een tijdelijke map staat.
- **Verwachten dat Automatisch opslaan werkt op een lokale schijf**: De schuifknop **Automatisch opslaan** linksboven in Word werkt alleen voor bestanden op OneDrive of SharePoint, niet op `C:\` of een netwerkschijf.

## Controle achteraf

- Open het herstelde document samen met de gebruiker en controleer of de laatste alinea's en opmaak compleet zijn.
- Sla het document op in OneDrive of SharePoint zodat **Automatisch opslaan** actief is en toekomstige wijzigingen automatisch versies opbouwen.
- Noteer in het ticket waar het bestand is teruggevonden en of Word mogelijk crashte door een invoegtoepassing; escaleer bij herhaalde crashes naar de 2e lijn met het Windows-gebeurtenislogboek (`Application`).

---
id: sd-word-opmaak-verspringt-stijlen-opsomming
title: Verspringende koppen, marges en opmaak in Word opschonen met Opmaak wissen en verborgen tekens
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los verspringende opsommingen, kapotte nummering en afwijkende lettertypen in Microsoft Word op met verborgen opmaaktekens en stijlen.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft Word, Microsoft 365]
tags: [Word, opmaak, stijlen, opsomming, nummering, verborgen tekens, opmaak wissen, plakken zonder opmaak, layout, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-word-sjabloon-normal-dotm-herstellen, sd-word-automatisch-herstellen-niet-opgeslagen, sd-office-donkere-modus-contrast-leesbaarheid]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers bellen regelmatig omdat een Word-document "een eigen leven lijkt te leiden": koppen verspringen, een opsomming begint ineens opnieuw bij 1 of er ontstaan grote lege witruimtes op een pagina. Meestal is de oorzaak geen softwarefout, maar vervuilde directe opmaak uit gekopieerde tekst (bijvoorbeeld vanuit websites, e-mails of PDF's) of verborgen sectie- en pagina-einden.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Onverklaarbare lege pagina of grote sprong halverwege de tekst | Handmatige pagina-einden, sectie-einden of tientallen lege `Enter`-regels | Zet **Alles weergeven (`¶`)** aan en verwijder overbodige eindes |
| Geplakte tekst heeft ander lettertype, grijze achtergrond of rare regelafstand | HTML- of PDF-opmaak is direct meegekopieerd | Gebruik **Alle opmaak wissen** of plak opnieuw met **Alleen tekst behouden** |
| Nummering springt verkeerd in of telt niet door | Genummerde lijst is handmatig gemengd met spaties of tabs | Pas één consistente lijststijl toe en gebruik `Tab` / `Shift+Tab` voor niveaus |
| Alle nieuwe documenten openen met afwijkend lettertype of marges | Lokale sjabloon `Normal.dotm` is aangepast of beschadigd | Herstel `Normal.dotm` via de standaard herstelprocedure |

## Stappenplan

1. Schakel in het tabblad **Start** de knop **Alles weergeven (`¶`)** in (sneltoets `Ctrl+Shift+8`) om spaties, tabs, alinea-einden (`¶`), zachte regeleinden (`↵`) en pagina-einden zichtbaar te maken.
2. Controleer op overtollige lege alinea's, handmatige pagina-einden of onbedoelde sectie-einden en verwijder deze met `Delete` of `Backspace`.
3. Selecteer de afwijkende alinea's en klik op **Start > Alle opmaak wissen** (het A-icoon met gummetje) om directe opmaak terug te zetten naar de standaardstijl **Standaard**.
4. Pas daarna de juiste ingebouwde stijlen toe (**Kop 1**, **Kop 2**, **Standaard**) uit het tabblad **Start > Stijlen** in plaats van los lettertypen en groottes te kiezen.
5. Moet er opnieuw tekst uit een e-mail, browser of PDF worden geplakt, gebruik dan altijd **Plakken > Alleen tekst behouden** (`Ctrl+Shift+V` in moderne Word-versies of rechtermuisklik > **A**-icoon).

```text safe
=== SNELTOETSEN WORD OPMAAK OPSCHONEN ===
Ctrl + Shift + 8   : Verborgen opmaaktekens (¶) aan- of uitzetten
Ctrl + Spatiebalk  : Directe tekenopmaak wissen (lettertype, kleur, vet)
Ctrl + Q           : Directe alinea-opmaak wissen (inspringing, regelafstand)
Ctrl + Shift + V   : Plakken zonder opmaak (alleen tekst behouden)
Shift + F1         : Deelvenster 'Opmaak weergeven' openen voor detaildiagnose
```

6. Klik bij een hardnekkige opsomming of nummering met rechts op het getal en kies **Doornummeren** of **Opnieuw beginnen bij 1**, en stel de inspringing in via **Lijstinspringing aanpassen** in plaats van spaties.

## Voorbeeld

```text output
Ticket M2612-0318 - Opmaak verspringt in beleidsdocument Word
Symptoom:
- Pagina 4 bleef half leeg en hoofdstuk 3 sprong telkens naar een verkeerde marge.

Diagnose (met ¶ ingeschakeld):
- Achter tabel 2 stonden een sectie-einde (Volgende pagina) en 6 zachte regeleinden.
- Tekst in paragraaf 3.2 was gekopieerd uit een webpagina met afwijkende marge en grijze arcering.

Oplossing:
- Onnodig sectie-einde verwijderd.
- Paragraaf 3.2 geselecteerd -> Alle opmaak wissen -> stijl 'Standaard' en 'Kop 2' toegepast.
- Gebruiker laten zien hoe 'Alleen tekst behouden' werkt bij kopiëren vanuit de browser.
```

## Veelvoorkomende fouten

- **Uitlijnen met spaties en `Enter`**: Dit breekt direct zodra de tekst wordt aangepast of op een andere printer/scherm wordt geopend; gebruik altijd tabs, tabellen of alinea-afstand.
- **Zachte regeleinden (`Shift+Enter`) gebruiken bij uitgevulde tekst**: Hierdoor wordt de laatste regel over de hele paginabreedte uitgerekt met enorme gaten tussen woorden.
- **Sectie-einde verwijderen zonder op kop- en voetteksten te letten**: Een sectie-einde bevat vaak een afwijkende paginarichting (liggend vs. staand); controleer direct het effect op omliggende pagina's.
- **Opmaakprobleem behandelen als Office-storing**: Office herinstalleren lost een vervuild document niet op; test altijd eerst in een leeg nieuw document.

## Controle achteraf

- Zet de verborgen tekens (`¶`) weer uit en bekijk het document in **Bestand > Afdrukken** (afdrukvoorbeeld) om te controleren of alle pagina-overgangen en marges kloppen.
- Controleer het **Navigatiedeelvenster** (`Beeld > Navigatiedeelvenster`) om te zien of alle koppen logisch onder elkaar staan.
- Sla het opgeschoonde document op en noteer in het ticket dat het document met stijlen is hersteld (geen softwarefout).

---
id: sd-excel-getallen-als-tekst-punt-komma
title: Excel herkent getallen of datums niet door punt/komma-decimaalscheiding (NL vs EN)
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los rekenfouten en tekstgetallen in Microsoft Excel op wanneer punt- en kommascheidingstekens botsen tussen Nederlandse en Engelse bestanden.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft Excel, Windows 11, Power Query]
tags: [Excel, decimaalteken, punt komma, getallen als tekst, datumnotatie, landinstellingen, SOM werkt niet, CSV, NL EN, formules]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-excel-csv-komma-puntkomma-inlezen-nederlands, excel-formules-berekenen-niet, sd-excel-draaitabel-vernieuwen-brongegevens]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelvoorkomende melding op financiële en administratieve afdelingen is dat `SOM()` in Excel `0` oplevert, getallen links uitgelijnd staan of datums als tekst blijven staan. Dit gebeurt bijna altijd doordat een bestand uit een Engelstalig systeem (met een punt als decimaalteken, zoals `1250.50`, of maand-dag-jaar datums) wordt geopend op een Nederlandse Windows-werkplek waar de komma het decimaalteken is.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Getallen staan links uitgelijnd met groen driehoekje en `SOM` geeft `0` | Getal is opgeslagen als tekst door verkeerd decimaalteken (`.` i.p.v. `,`) | Converteer kolom via **Tekst naar kolommen** of Power Query met juiste landinstelling |
| Bedrag `12.50` verandert automatisch in een datum (`12-mei`) | Nederlandse Excel interpreteert punt-notatie soms als datum | Importeer ruwe data via **Gegevens > Uit tekst/CSV** in plaats van dubbelklikken |
| Excel gebruikt plots een punt in plaats van een komma bij alle bestanden | Windows-landinstelling of Excel-optie **Systeemscheidingstekens** staat afwijkend | Controleer Windows-regio en `Bestand > Opties > Geavanceerd` |
| Datums zoals `03/15/2026` worden niet gesorteerd of herkend | Bronbestand gebruikt `MM/DD/YYYY` in plaats van `DD-MM-YYYY` | Zet kolom om via **Gegevens > Tekst naar kolommen > Datum: MDJ** |

## Stappenplan

1. Controleer eerst de huidige land- en scheidingstekeninstellingen van Windows op de werkplek met PowerShell.

```powershell safe
Get-Culture | Select-Object Name, DisplayName,
  @{Name='Decimaalteken';Expression={$_.NumberFormat.NumberDecimalSeparator}},
  @{Name='Duizendtallen';Expression={$_.NumberFormat.NumberGroupSeparator}},
  @{Name='Lijstscheiding';Expression={$_.TextInfo.ListSeparator}}
```

2. Controleer in Excel via **Bestand > Opties > Geavanceerd** (onder *Opties voor bewerken*) of **Systeemscheidingstekens gebruiken** is aangevinkt. Als een gebruiker dit eerder handmatig heeft overschreven, zet het vinkje dan terug zodat Excel weer het Windows-systeem volgt.
3. Om een bestaande kolom met Engelstalige getallen (zoals `1,250.75`) veilig naar Nederlandse getallen om te zetten zonder datums te beschadigen:
   - Selecteer de betreffende kolom.
   - Ga naar **Gegevens > Tekst naar kolommen > Gescheiden > Volgende > Volgende**.
   - Klik in stap 3 op **Geavanceerd** en stel tijdelijk in: Decimaalteken `.` (punt) en Scheidingsteken voor duizendtallen `,` (komma). Klik op **OK** en **Voltooien**.
4. Voor kolommen met Amerikaanse datums (`MM/DD/YYYY`): gebruik eveneens **Gegevens > Tekst naar kolommen**, ga naar stap 3, kies **Datum: MDJ** en klik op **Voltooien**.
5. Moet de gebruiker dit rapport wekelijks inlezen uit een exportbestand, gebruik dan **Gegevens > Gegevens ophalen > Uit bestand > Uit tekst/CSV** en kies in Power Query **Met landinstelling** (bijv. `Engels (Verenigde Staten)`).

## Voorbeeld

```text output
Name  DisplayName            Decimaalteken Duizendtallen Lijstscheiding
----  -----------            ------------- ------------- --------------
nl-NL Nederlands (Nederland) ,             .             ;

Ticketnotitie:
- Gebruiker opende Amerikaanse ERP-export waarin bedragen als 1450.25 stonden.
- Kolom D geconverteerd via Gegevens > Tekst naar kolommen > Geavanceerd (decimaal = punt).
- Cel D52 met =SOM(D2:D51) berekent nu direct het juiste totaalbedrag (18.420,75).
```

## Veelvoorkomende fouten

- **Blindelings `Zoeken en vervangen` (`.` door `,`) over het hele werkblad uitvoeren**: Hiermee worden ook puntjes in omschrijvingen, artikelnummers of IP-adressen verminkt en veranderen bedragen met duizendtallen (`1,250.50`) in ongeldige tekst.
- **Alleen de celopmaak op `Valuta` of `Getal` zetten**: Celopmaak verandert het onderliggende datatype van tekst niet; een tekststring blijft genegeerd worden door `SOM()`.
- **Windows-landinstellingen naar Engels omzetten voor één bestand**: Daardoor raken andere Nederlandse bestanden, sjablonen en macro's ontregeld.

## Controle achteraf

- Controleer of de geconverteerde getallen nu standaard **rechts** uitlijnen en of de `SOM()`-formule of statusbalk (onderaan Excel) direct een som en gemiddelde toont bij selectie van meerdere cellen.
- Verifieer steekproefsgewijs of datums met een dag groter dan 12 (zoals `15-03-2026`) correct als datum worden herkend.
- Sla het bestand op als `.xlsx` (niet terug als `.csv`) zodat de juiste datatypes behouden blijven.

---
id: sd-excel-draaitabel-vernieuwen-brongegevens
title: Draaitabel (PivotTable) in Excel vernieuwt niet of mist nieuwe rijen oplossen
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los problemen op waarbij een draaitabel in Excel nieuwe gegevens niet meeneemt, verouderde waarden toont of foutmeldingen geeft bij het vernieuwen.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft Excel, Microsoft 365]
tags: [Excel, draaitabel, PivotTable, vernieuwen, brongegevens, tabel, Ctrl+T, cache, filter, rapportage]
wp: [B1-K1-W1, B1-K1-W2]
related: [excel-formules-berekenen-niet, servicedesk-excel-traag-grote-bestanden-formules-diagnose, sd-excel-getallen-als-tekst-punt-komma]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een draaitabel (*PivotTable*) in Excel werkt met een eigen interne gegevenscache en past zich niet automatisch aan zodra iemand een cel in het brontabblad wijzigt. Wanneer een gebruiker meldt dat nieuwe rijen ontbreken, verwijderde items nog zichtbaar zijn of totalen niet kloppen, los je dat met onderstaande controlepunten snel en structureel op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Gewijzigde bedragen in het brontabblad staan nog niet in de draaitabel | Draaitabel is nog niet vernieuwd (cache is verouderd) | Klik in de draaitabel en druk op `Alt+F5` (of `Ctrl+Alt+F5` voor alles) |
| Nieuwe rijen onderaan het brontabblad verschijnen ook na vernieuwen niet | Gegevensbron verwijst naar een vast celbereik (bijv. `$A$1:$G$200`) | Pas bereik aan via **Gegevensbron wijzigen** of zet bron om naar een Excel-tabel (`Ctrl+T`) |
| Foutmelding "De veldnaam van de draaitabel is niet geldig" bij vernieuwen | Een kolomkop in de bronrij is leeg of samengevoegd | Controleer rij 1 van het bronbereik op lege of samengevoegde kopcellen |
| Oude, verwijderde waarden blijven in het filtermenu van de draaitabel staan | Cache bewaart verwijderde items (`Aantal items per veld behouden`) | Zet **Draaitabelopties > Gegevens > Aantal items per veld behouden** op `Geen` en vernieuw |

## Stappenplan

1. Klik ergens in de draaitabel zodat de contexttabbladen **Draaitabel analyseren** (of *Analyseren*) en **Ontwerpen** bovenaan verschijnen.
2. Klik op **Draaitabel analyseren > Vernieuwen > Alles vernieuwen** (sneltoets `Ctrl+Alt+F5`).
3. Ontbreken de nieuw toegevoegde rijen nog steeds, klik dan op **Draaitabel analyseren > Gegevensbron wijzigen** en controleer of de stippellijn het volledige bereik inclusief de nieuwe rijen omsluit.
4. Voorkom dat dit elke maand opnieuw gebeurt: klik in het brontabblad, druk op `Ctrl+T` om van het bereik een officiële **Excel-tabel** te maken (geef de tabel een duidelijke naam, bijv. `TblOmzet`), en koppel de draaitabel via **Gegevensbron wijzigen** aan die tabelnaam.
5. Controleer of er geen verborgen filters of slicers actief zijn die nieuwe rijen verbergen (kijk naar trechtericoontjes in de draaitabel en bij gekoppelde slicers).
6. Schakel optioneel automatische verversing bij openen in via rechtermuisklik op de draaitabel > **Draaitabelopties > Gegevens > Gegevens vernieuwen bij het openen van het bestand**.

```text safe
=== CONTROLECHECKLIST DRAAITABEL VERNIEUWEN ===
1. Berekeningsopties : Tab Formules > Berekeningsopties = Automatisch
2. Gegevensbron      : Is de bron een dynamische Excel-tabel (Ctrl+T) i.p.v. vast bereik?
3. Kolomkoppen       : Heeft elke kolom in het bronbereik een unieke, niet-lege kop?
4. Filters / Slicers : Zijn er geen actieve filters die nieuwe waarden uitsluiten?
5. Beveiliging       : Is het werkblad niet beveiligd tegen wijzigingen?
6. Oude cache-items  : Draaitabelopties > Gegevens > Items behouden = Geen
```

## Voorbeeld

```text output
Ticket M2612-0341 - Draaitabel mist decembercijfers
Bevindingen:
- Gebruiker had 45 nieuwe rijen toegevoegd (rij 401 t/m 445) op tabblad 'Data'.
- Draaitabel verwees nog naar vast bereik Data!$A$1:$H$400.

Uitgevoerde acties:
1. Bereik A1:H445 op tabblad 'Data' omgezet naar Excel-tabel 'TblVerkoop' (Ctrl+T).
2. In draaitabel via 'Gegevensbron wijzigen' het bereik aangepast naar TblVerkoop.
3. Alles vernieuwd (Ctrl+Alt+F5) en optie 'Vernieuwen bij openen' aangezet.
Resultaat: Decembercijfers direct zichtbaar; nieuwe rijen groeien voortaan automatisch mee.
```

## Veelvoorkomende fouten

- **Een heel werkblad of hele kolommen (`A:H`) als bron selecteren**: Hierdoor ontstaan duizenden `(leeg)`-rijen in de draaitabel, wordt het bestand onnodig groot en werken datumgroeperingen niet meer.
- **Brongegevens bevatten subtotaalrijen of lege tussenrijen**: Subtotalen worden dubbel meegeteld en lege rijen onderbreken de automatische selectie bij het aanmaken van een tabel.
- **Werkbladbeveiliging vergeten**: Op een beveiligd tabblad kan Excel een draaitabel niet uitbreiden of vernieuwen, wat leidt tot een vage waarschuwing dat de draaitabel niet over bestaande cellen kan worden uitgebreid.
- **Externe koppeling niet gecontroleerd**: Als de draaitabel gegevens ophaalt uit een ander Excel-bestand of database op een netwerkschijf, moet die bron bereikbaar zijn en moet inhoud (externe verbindingen) zijn ingeschakeld.

## Controle achteraf

- Laat de gebruiker één testrij onderaan de tabel toevoegen, op **Alles vernieuwen** (`Ctrl+Alt+F5`) klikken en bevestigen dat de waarde direct in de draaitabel verschijnt.
- Verwijder de testrij weer, vernieuw nogmaals en sla de werkmap op.
- Noteer in het ticket dat het vaste bereik is vervangen door een dynamische Excel-tabel zodat het incident niet maandelijks terugkeert.

---
id: sd-excel-macros-geblokkeerd-motw-internet
title: Excel-macro's geblokkeerd door Mark of the Web (MOTW): veilig beoordelen en deblokkeren
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Beoordeel en hef de Mark of the Web-blokkade op voor vertrouwde Excel-macrobestanden zonder de organisatiebeveiliging te verzwakken.
kind: procedure
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft Excel, Windows 11, Security]
tags: [Excel, macro, MOTW, Mark of the Web, geblokkeerd, Zone.Identifier, xlsm, beveiliging, vertrouwde locatie, servicedesk]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-geblokkeerd-bestand-office-beveiligingswaarschuwing, excel-werkmap-beschadigd, sd-excel-draaitabel-vernieuwen-brongegevens]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Office blokkeert standaard VBA-macro's in bestanden die afkomstig zijn van internet, e-mailbijlagen of externe portals. Gebruikers zien een rode balk met de melding **BEVEILIGINGSRISICO: Microsoft heeft het uitvoeren van macro's geblokkeerd omdat de bron van dit bestand niet wordt vertrouwd**. Deze beveiliging werkt via het *Mark of the Web*-kenmerk (MOTW). Op de servicedesk moet je eerst de veiligheid beoordelen en pas daarna het bestand op de juiste manier deblokkeren.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Rode balk zonder knop **Inhoud inschakelen** bij `.xlsm`-bestand | Bestand bevat het NTFS-kenmerk `Zone.Identifier` (MOTW, ZoneId=3) | Verifieer de afzender en hef MOTW op via Eigenschappen > **Blokkering opheffen** |
| Optie **Blokkering opheffen** ontbreekt in Bestanseigenschappen | Bestand staat op een niet-vertrouwde netwerkshare of OneDrive-map, of beleid blokkeert macro's volledig | Controleer of het bestand lokaal staat en check het groepsbeleid / Intune-beleid |
| Macro blijft geblokkeerd nadat bestand is verplaatst van `Downloads` | Het MOTW-kenmerk reist mee bij verplaatsen op hetzelfde NTFS-volume | Verwijder `Zone.Identifier` expliciet of plaats in een goedgekeurde Vertrouwde locatie |
| Gebruiker ontving onverwacht een factuur of formulier met macro's van extern | Mogelijke phishing of malwarecampagne | **Niet deblokkeren**; meld direct als beveiligingsincident bij Security / 2e lijn |

## Stappenplan

1. **Voer altijd eerst de veiligheidscheck uit**:
   - Wie is de afzender en verwachtte de gebruiker dit macrobestand?
   - Is het een bekend intern sjabloon of een geverifieerde leverancier?
   - Bij enige twijfel: **blokkade NIET opheffen** en eerst laten controleren door de 2e lijn of Security.
2. Controleer op de werkplek met PowerShell of het bestand daadwerkelijk een `Zone.Identifier`-stream (MOTW) bevat.

```powershell safe
Get-Item -Path "$env:USERPROFILE\Downloads\rapportage.xlsm" -Stream Zone.Identifier -ErrorAction SilentlyContinue
Get-Content -Path "$env:USERPROFILE\Downloads\rapportage.xlsm" -Stream Zone.Identifier -ErrorAction SilentlyContinue
```

3. Sluit het Excel-bestand volledig voordat je de blokkade opheft.
4. Laat de gebruiker met de rechtermuisknop op het bestand klikken in Verkenner, kies **Eigenschappen**, vink onderaan op het tabblad **Algemeen** het vakje **Blokkering opheffen** aan en klik op **Toepassen** en **OK**.
5. Open het bestand opnieuw in Excel. De rode balk is nu verdwenen of vervangen door de normale gele melding (afhankelijk van het organisatiebeleid).
6. Werkt het om een terugkerend intern macrobestand op een netwerkschijf? Schakel dan **nooit** globaal alle macro's in via het Vertrouwenscentrum, maar vraag de 2e lijn om de specifieke map als **Vertrouwde locatie** (*Trusted Location*) of het macrocertificaat als **Vertrouwde uitgever** in te richten.

## Voorbeeld

```text output
[ZoneTransfer]
ZoneId=3
ReferrerUrl=https://portal.leverancier.example/exports/
HostUrl=https://portal.leverancier.example/exports/rapportage.xlsm

Ticketnotitie:
- Afzender en portal geverifieerd met teamleider Financien (bekende kwartaalrapportage).
- Bestand had ZoneId=3 (Internet / MOTW).
- Excel gesloten, via Eigenschappen > Blokkering opheffen MOTW verwijderd.
- Gebruiker heeft rapportage heropend en macro getest: werkt zonder foutmelding.
```

## Veelvoorkomende fouten

- **In het Vertrouwenscentrum kiezen voor "Alle VBA-macro's inschakelen"**: Dit opent een groot beveiligingslek voor de hele werkplek en is vrijwel altijd in strijd met het informatiebeveiligingsbeleid.
- **Bestand open laten staan tijdens het opheffen van de blokkade**: Zolang Excel het bestand vergrendelt, kan de wijziging mislukken of blijft de oude beveiligingsstatus actief tot heropenen.
- **Ongeverifieerde bijlagen van externe afzenders deblokkeren**: Macro's in onverwachte facturen, offertes of verzendbewijzen zijn een klassieke malware-route.
- **Niet controleren of Intune/GPO macro's op organisatieniveau blokkeert**: Als de organisatie macro's zonder digitale handtekening via beleid verbiedt, helpt lokaal deblokkeren niet en moet het bestand gesigneerd worden door beheer.

## Controle achteraf

- Laat de gebruiker de macro één keer uitvoeren om te bevestigen dat de functionaliteit werkt.
- Adviseer de gebruiker om goedgekeurde macrobestanden op de aangewezen interne werklocatie op te slaan in plaats van telkens opnieuw uit e-mail of `Downloads` te openen.
- Leg in het ticket vast **wie** de herkomst van het bestand heeft bevestigd en waarom het veilig is gedeblokkeerd.

---
id: sd-powerpoint-presentatorweergave-verkeerd-scherm
title: PowerPoint Presentatorweergave staat op het verkeerde scherm of beamer omwisselen
category: servicedesk
subcategory: Windows 11 en werkplek
description: Wissel de PowerPoint Presentatorweergave en het publieksscherm direct om wanneer notities op de beamer of vergader-tv zichtbaar zijn.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft PowerPoint, Windows 11, Beeldschermen]
tags: [PowerPoint, presentatorweergave, beamer, tweede scherm, sprekersnotities, Win+P, uitbreiden, vergaderzaal, diavoorstelling, scherm omwisselen]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-powerpoint-video-speelt-niet-af-embed, sd-office-donkere-modus-contrast-leesbaarheid]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vlak voor een belangrijke vergadering of presentatie bellen gebruikers vaak in haast omdat de sprekersnotities op de grote vergader-tv of beamer staan, terwijl de dia's zelf op het laptopscherm verschijnen. Met een paar gerichte handelingen in Windows en PowerPoint wissel je beide schermen binnen enkele seconden om.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Notities staan op de beamer en de dia's op het laptopscherm | PowerPoint stuurt de diavoorstelling naar het verkeerde beeldscherm | Klik tijdens de presentatie bovenaan op **Weergave-instellingen > Presentatorweergave en diavoorstelling omwisselen** |
| Presentatorweergave start helemaal niet; beide schermen tonen exact hetzelfde | Windows-projectiemodus staat op **Dupliceren** in plaats van **Uitbreiden** | Druk op `Win+P` en kies **Uitbreiden** |
| Tweede scherm blijft zwart of PowerPoint ziet maar één monitor | HDMI/USB-C-kabel of dockingstation detecteert het externe scherm niet | Controleer kabel, kies juiste HDMI-ingang op tv/beamer en check beeldschermdetectie |
| Gebruiker wil juist géén notities zien, alleen gespiegeld beeld | **Presentatorweergave gebruiken** staat aan in PowerPoint | Vink in tabblad **Diavoorstelling** de optie **Presentatorweergave gebruiken** uit |

## Stappenplan

1. Druk op de Windows-toets + `P` (`Win+P`) en controleer de projectiemodus:
   - Kies **Uitbreiden** als de spreker notities op de laptop wil zien en het publiek alleen de dia's op de beamer/tv.
   - Kies **Dupliceren** als beide schermen exact hetzelfde moeten tonen (bijvoorbeeld bij live software-demo's).
2. Start de diavoorstelling in PowerPoint met `F5` (vanaf begin) of `Shift+F5` (huidige dia).
3. Staan de schermen verkeerd om? Klik dan in de bovenste balk van de Presentatorweergave op **Weergave-instellingen** en kies **Presentatorweergave en diavoorstelling omwisselen**.
4. Wil je dit al vóór de start van de presentatie goed zetten, ga dan in PowerPoint naar het tabblad **Diavoorstelling**, open het dropdownmenu **Beeldscherm** (rechts in het lint) en selecteer expliciet de beamer of vergader-tv in plaats van `Automatisch`.
5. Wordt het externe scherm niet herkend, controleer dan via PowerShell of Windows meerdere actieve monitoren detecteert.

```powershell safe
Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorBasicDisplayParams -ErrorAction SilentlyContinue |
  Select-Object InstanceName, Active, MaxHorizontalImageSize, MaxVerticalImageSize
```

6. Controleer bij een vergaderruimte met draadloos presenteren (zoals Barco ClickShare of Miracast) of de vergader-tv op het juiste ingangskanaal staat en of het laptopscherm als hoofdscherm is ingesteld in **Instellingen > Systeem > Beeldscherm**.

## Voorbeeld

```text output
Ticket M2612-0355 - Sprekersnotities zichtbaar op scherm in vergaderzaal B2
Diagnose:
- Laptop aangesloten via USB-C op vergader-tv.
- Windows stond op 'Uitbreiden', maar de vergader-tv was als primair scherm ingesteld.

Oplossing:
1. Diavoorstelling gestart met F5.
2. Via 'Weergave-instellingen' > 'Presentatorweergave en diavoorstelling omwisselen' direct omgedraaid.
3. In PowerPoint onder tabblad Diavoorstelling > Beeldscherm vastgezet op Beeldscherm 2.
Resultaat: Publiek ziet alleen de dia's, spreker ziet notities en volgende dia op de laptop.
```

## Veelvoorkomende fouten

- **Kabels loshalen en opnieuw inpluggen terwijl PowerPoint al presenteert**: Dit kan ervoor zorgen dat Windows-vensters verspringen of de audio-uitvoer terugvalt op de laptop.
- **Vergeten dat `Win+P` op Dupliceren staat**: Zolang Windows schermen dupliceert, ziet PowerPoint maar één virtueel scherm en werkt de Presentatorweergave niet.
- **Teams-schermdeling verwarren met beamerweergave**: Bij hybride vergaderingen deelt de gebruiker soms per ongeluk het laptopscherm met notities in Teams in plaats van het diavoorstelling-venster; adviseer in dat geval **PowerPoint Live** in Teams.

## Controle achteraf

- Klik een paar dia's vooruit en achteruit om te verifiëren dat de weergave soepel loopt en de sprekersnotities alleen op het laptopscherm zichtbaar zijn.
- Test bij een hybride vergadering of deelnemers op afstand ook alleen de dia's zien en niet de presentatornotities.
- Sluit het ticket af met een korte tip over `Win+P` en **Weergave-instellingen** zodat de gebruiker dit een volgende keer zelf binnen 10 seconden kan aanpassen.

---
id: sd-powerpoint-video-speelt-niet-af-embed
title: Ingesloten video of audio in PowerPoint speelt niet af op andere laptop
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los niet-werkende video's en geluidsfragmenten in PowerPoint op door gekoppelde media in te sluiten en mediacompatibiliteit te optimaliseren.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft PowerPoint, Microsoft 365, Multimedia]
tags: [PowerPoint, video speelt niet af, audio, embed, insluiten, gekoppeld bestand, MP4, codec, mediacompatibiliteit, presentatie]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-powerpoint-presentatorweergave-verkeerd-scherm, servicedesk-geblokkeerd-bestand-office-beveiligingswaarschuwing, sd-office-donkere-modus-contrast-leesbaarheid]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klassiek probleem op de servicedesk: een presentatie met video of audio werkt prima op de laptop van de maker, maar op de presentatielaptop in de zaal of bij een collega verschijnt een grijs vak, een foutmelding of blijft het beeld stilstaan. Meestal is de video alleen *gekoppeld* in plaats van *ingesloten*, of gebruikt het bestand een codec die op de andere werkplek ontbreekt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding "Kan media niet afspelen" of klein `.pptx`-bestand ondanks grote video | Video is als **Koppeling naar bestand** ingevoegd en het videobestand staat alleen op de oorspronkelijke pc | Voeg video opnieuw in met **Invoegen** (ingesloten) op de originele laptop |
| Video geeft zwart beeld of alleen geluid op andere Windows-laptop | Niet-standaard videoformaat of codec (bijv. `.mov`, `.avi` of HEVC) | Gebruik in PowerPoint **Bestand > Info > Mediacompatibiliteit optimaliseren** |
| Online video (YouTube/Stream) laadt niet op de presentatielaptop | Geen internetverbinding, firewall/proxy blokkade of niet ingelogd op Microsoft 365 | Controleer netwerkverbinding en inlogstatus, of gebruik een lokaal ingesloten MP4-bestand |
| Presentatie is te groot om te mailen of hapert tijdens afspelen | Ongecomprimeerde 4K-video ingesloten in de presentatie | Gebruik **Bestand > Info > Media comprimeren > Full HD (1080p)** of **HD (720p)** |

## Stappenplan

1. Controleer eerst de bestandsgrootte van de `.pptx` en kijk of er losse videobestanden in dezelfde map staan met onderstaand PowerShell-commando. Een presentatie van slechts 2 MB kan onmogelijk een ingesloten video van 80 MB bevatten.

```powershell safe
Get-ChildItem -Path "$env:USERPROFILE\Documents" -Include *.pptx, *.mp4, *.mov, *.wmv -Recurse -ErrorAction SilentlyContinue |
  Select-Object Name, @{Name='GrootteMB';Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime
```

2. Open de presentatie op de oorspronkelijke werkplek (waar de video nog wel werkt) en ga naar **Bestand > Info**.
3. Klik indien zichtbaar op **Mediacompatibiliteit optimaliseren**. PowerPoint zet oudere of minder gangbare codecs automatisch om naar een breed ondersteund formaat.
4. Is de video destijds gekoppeld in plaats van ingesloten? Verwijder het videoframe op de dia, ga naar **Invoegen > Video > Dit apparaat**, selecteer het videobestand (bij voorkeur `.mp4` met H.264-video en AAC-audio) en klik op de hoofdknop **Invoegen** (niet op het pijltje *Koppelen aan bestand*).
5. Gebruik daarna indien nodig **Bestand > Info > Media comprimeren > Full HD (1080p)** zodat het bestand hanteerbaar blijft en vlot afspeelt op gemiddelde vergaderlaptops.
6. Controleer bij afspelen op een vergader-tv of het geluid via het juiste uitvoerapparaat loopt (klik op het luidsprekericoon rechtsonder in de Windows-taakbalk en kies de HDMI/tv-uitvoer).

## Voorbeeld

```text output
Name                      GrootteMB LastWriteTime
----                      --------- -------------
Productlancering_2026.pptx      3.42 09-12-2026 09:15
Demo_Fabriek.mov              142.80 08-12-2026 16:40

Ticketnotitie:
- Presentatie was slechts 3,42 MB: Demo_Fabriek.mov bleek alleen gekoppeld vanaf bureaublad van de maker.
- Video op oorspronkelijke laptop opnieuw ingesloten via Invoegen > Video > Dit apparaat.
- Daarna 'Mediacompatibiliteit optimaliseren' en 'Media comprimeren (1080p)' uitgevoerd.
- Nieuwe presentatie (28 MB) getest op zaallaptop: beeld en geluid spelen direct vloeiend af.
```

## Veelvoorkomende fouten

- **De `.pptx` openen in PowerPoint voor het web terwijl complexe codecs nodig zijn**: Gebruik in een vergaderzaal bij voorkeur de desktopversie van PowerPoint voor betrouwbare lokale videoweergave.
- **Alleen het PowerPoint-bestand op een USB-stick zetten bij gekoppelde video's**: Zonder insluiten blijft het pad verwijzen naar `C:\Users\...` van de maker.
- **Deelnemers in Teams horen het videoguid niet**: Bij schermdelen in Microsoft Teams moet de schakelaar **Computergeluid opnemen** expliciet worden aangezet.

## Controle achteraf

- Kopieer de bijgewerkte `.pptx` naar een andere map (of test op de presentatielaptop zelf) en speel de volledige diavoorstelling af inclusief audio.
- Controleer of de overgang vóór en ná de videodia soepel verloopt en of de video automatisch of bij klikken start zoals de spreker wenst.
- Noteer in het ticket dat de media is ingesloten en geoptimaliseerd, en adviseer voor toekomstige video's altijd het MP4 (H.264/AAC)-formaat.

---
id: sd-pdf-invulbaar-formulier-slaat-niet-op
title: Ingevuld PDF-formulier wordt leeg opgeslagen: browser-viewer versus Adobe Acrobat Reader
category: servicedesk
subcategory: Browsers en webapps
description: Voorkom dat ingevulde PDF-formulieren leeg worden opgeslagen of verzonden door het juiste standaardprogramma en de juiste opslagmethode te gebruiken.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Adobe Acrobat Reader, Microsoft Edge, Google Chrome, PDF]
tags: [PDF, formulier, leeg opgeslagen, Acrobat Reader, Edge, Chrome, XFA, standaardapp, invulbaar, opslaan als]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-pdf-standaardprogramma-printproblemen-diagnose, servicedesk-pdf-digitaal-ondertekenen-certificaat-hulp, sd-pdf-samenvoegen-comprimeren-gebruikershulp]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers vullen een declaratie-, HR- of overheidsformulier in PDF-formaat in, slaan het op en sturen het door — waarna de ontvanger een volledig leeg formulier opent. De oorzaak is vrijwel altijd dat het PDF-bestand in de ingebouwde PDF-viewer van de webbrowser (Edge of Chrome) is geopend en verkeerd is opgeslagen, of dat het een dynamisch XFA-formulier is dat alleen goed werkt in Adobe Acrobat Reader.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Ingevuld formulier in browser opgeslagen, maar opent leeg bij ontvanger | Browser-viewer sloeg de originele versie op in plaats van *Met uw wijzigingen* | Open en vul het bestand in via **Adobe Acrobat Reader** en gebruik **Bestand > Opslaan als** |
| Melding "Please wait... If this message is not eventually replaced..." | PDF gebruikt Adobe XFA-technologie, niet ondersteund door browser-viewers | Download het bestand eerst naar `Documenten` en open het direct in **Adobe Acrobat Reader** |
| PDF-bestanden openen standaard in Edge of Chrome na een Windows-update | Standaard-app voor `.pdf` is teruggezet naar de browser | Wijzig de standaard-app voor `.pdf` naar **Adobe Acrobat Reader** |
| Invulvelden zijn wel zichtbaar, maar kunnen niet worden aangeklikt | Bestand is een platte scan of beveiligd tegen bewerken | Gebruik de functie **Invullen en ondertekenen** in Acrobat Reader of vraag een invulbare versie op |

## Stappenplan

1. Controleer welk programma op de werkplek momenteel als standaard-app voor `.pdf` staat ingesteld via PowerShell.

```powershell safe
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.pdf\UserChoice" -ErrorAction SilentlyContinue |
  Select-Object ProgId
```

2. Ziet de uitvoer eruit als `MSEdgePDF` of `ChromeHTML` in plaats van `AcroExch.Document.DC`? Dan opent Windows PDF-formulieren standaard in de browser.
3. Laat de gebruiker het formulier eerst lokaal opslaan (bijvoorbeeld in `Documenten`) in plaats van het direct vanuit de browser of e-mail in te vullen.
4. Klik met de rechtermuisknop op het opgeslagen PDF-bestand > **Openen met > Adobe Acrobat Reader** (of stel dit blijvend in via **Eigenschappen > Wijzigen > Adobe Acrobat Reader**).
5. Vul de velden in Acrobat Reader in en kies vervolgens **Bestand > Opslaan als** met een duidelijke nieuwe bestandsnaam (bijvoorbeeld `Declaratie_2026_ingevuld.pdf`).
6. Moet het formulier na invullen niet meer gewijzigd kunnen worden door ontvangers (bijvoorbeeld bij verzending per e-mail), kies dan **Bestand > Afdrukken > Microsoft Print to PDF** om een "platte" (niet-bewerkbare) kopie te maken.

## Voorbeeld

```text output
ProgId
------
MSEdgePDF

Ticketnotitie:
- Gebruiker vulde een overheidsformulier in via Microsoft Edge en zag de melding 'Please wait...'.
- Standaard-app voor .pdf omgezet van MSEdgePDF naar Adobe Acrobat Reader via Windows-instellingen.
- Bestand gedownload naar Documenten, geopend in Acrobat Reader, ingevuld en opgeslagen als nieuwe PDF.
- Testbestand gesloten en heropend: alle ingevulde velden en vinkjes blijven behouden.
```

## Veelvoorkomende fouten

- **Invullen in de browser en daarna op "Downloaden" klikken zonder "Met uw wijzigingen" te kiezen**: De browser downloadt dan opnieuw het lege bronbestand van de webserver.
- **Direct vanuit Outlook-voorbeeldweergave of webmail bewerken**: Wijzigingen gaan verloren zodra het voorbeeldvenster sluit.
- **Microsoft Print to PDF gebruiken als het formulier later nog digitaal ondertekend of verder ingevuld moet worden**: Afdrukken naar PDF maakt alle invulvelden en handtekeningvelden permanent plat; gebruik dit alleen als definitieve eindversie.

## Controle achteraf

- Sluit Adobe Acrobat Reader volledig en open het opgeslagen PDF-bestand opnieuw om samen met de gebruiker te verifiëren dat alle ingevulde gegevens daadwerkelijk zichtbaar zijn.
- Controleer bij verzending per e-mail dat de **nieuwe** opgeslagen versie als bijlage wordt gekozen en niet het oorspronkelijke lege bestand uit `Downloads`.
- Noteer in het ticket of de standaard-app voor `.pdf` is aangepast en of Adobe Acrobat Reader aanwezig en bijgewerkt is.

---
id: sd-pdf-samenvoegen-comprimeren-gebruikershulp
title: PDF-bestanden verkleinen of samenvoegen zonder onveilige online websites te gebruiken
category: servicedesk
subcategory: Browsers en webapps
description: Help gebruikers PDF-bestanden veilig te verkleinen of samen te voegen met lokale goedgekeurde middelen in plaats van publieke websites.
kind: procedure
platform: Windows 10/11 / Microsoft 365
difficulty: beginner
tech: [PDF, Microsoft 365, Adobe Acrobat, Security]
tags: [PDF, comprimeren, samenvoegen, verkleinen, datalek, AVG, informatiebeveiliging, Microsoft Print to PDF, bijlage te groot, servicedesk]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-pdf-standaardprogramma-printproblemen-diagnose, sd-pdf-invulbaar-formulier-slaat-niet-op, servicedesk-pdf-digitaal-ondertekenen-certificaat-hulp]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een PDF te groot is om te e-mailen of wanneer meerdere losse PDF's tot één dossier moeten worden samengevoegd, zoeken gebruikers vaak via Google naar gratis "PDF merge" of "PDF compress" websites. Het uploaden van interne documenten, contracten of persoonsgegevens naar onbekende publieke websites vormt echter een direct risico op een **datalek (AVG)**. Met deze handleiding bied je gebruikers veilige, lokale alternatieven.

## Diagnose en oorzaken

| Situatie / wens gebruiker | Risico bij publieke PDF-website | Veilig lokaal alternatief |
| --- | --- | --- |
| Word- of PowerPoint-export als PDF is te groot voor e-mail | Document met bedrijfsdata wordt geüpload naar externe servers | Exporteer opnieuw vanuit Word/PowerPoint met **Minimale grootte (online publiceren)** |
| Gescande PDF is tientallen MB's groot | Scans bevatten vaak persoonsgegevens of handtekeningen | Scan opnieuw op 150-200 dpi (zwart-wit/grijswaarden) of comprimeer met goedgekeurde lokale PDF-tool |
| Meerdere PDF's samenvoegen tot één bestand | Onbekende bewaartermijn en verwerkersstatus van de website | Gebruik **Adobe Acrobat** (indien gelicentieerd) of goedgekeurde lokale tool uit Bedrijfsportaal/Software Center |
| Enkele pagina's uit een grote PDF halen | Gevoelig brondocument verlaat de bedrijfsomgeving | Kies **Afdrukken > Microsoft Print to PDF** en vul alleen het gewenste paginabereik in (bijv. `2-5`) |

## Stappenplan

1. Leg de gebruiker kort en vriendelijk uit waarom publieke gratis PDF-websites niet toegestaan zijn voor werkdocumenten (gegevens verlaten de organisatie zonder verwerkersovereenkomst).
2. **PDF verkleinen vanuit Office (Word, Excel, PowerPoint)**:
   - Open het originele Office-document.
   - Kies **Bestand > Opslaan als** (of **Exporteren > PDF/XPS maken**).
   - Kies bestandstype **PDF (*.pdf)** en selecteer bij *Optimaliseren voor* de optie **Minimale grootte (online publiceren)**.
3. **Specifieke pagina's uit een bestaande PDF splitsen (zonder extra software)**:
   - Open de PDF in Adobe Acrobat Reader of Microsoft Edge.
   - Klik op **Afdrukken** (`Ctrl+P`), kies als printer **Microsoft Print to PDF**.
   - Vul bij **Pagina's** het gewenste bereik in (bijvoorbeeld `1-3, 7`) en sla het resultaat lokaal op.
4. **Meerdere PDF's samenvoegen of zware scans comprimeren**:
   - Controleer of de gebruiker een **Adobe Acrobat Pro/Standard**-licentie heeft (`Gereedschappen > Bestanden combineren` of `PDF optimaliseren`).
   - Heeft de gebruiker geen Acrobat-licentie, controleer dan of er binnen de organisatie een goedgekeurde, volledig lokaal werkende PDF-tool beschikbaar is in het **Bedrijfsportaal (Company Portal)** of **Software Center** (bijvoorbeeld een goedgekeurde lokale PDF-editor zonder cloud-upload).
5. Is het bestand ondanks verkleinen nog te groot voor e-mail (> 20-25 MB)? Adviseer dan om het bestand veilig te delen via een **OneDrive- of SharePoint-koppeling** in plaats van als e-mailbijlage.

```text safe
=== BESLISBOOM VEILIG PDF BEWERKEN (SERVICEDESK) ===
1. Komt de PDF uit Word/PowerPoint?
   -> Ja: Opnieuw opslaan als PDF met optie 'Minimale grootte'.
2. Moeten er alleen pagina's uit een PDF gehaald worden?
   -> Ja: Afdrukken naar 'Microsoft Print to PDF' met paginabereik.
3. Moeten meerdere PDF's samengevoegd of gecomprimeerd worden?
   -> Heeft gebruiker Adobe Acrobat licentie? Gebruik Adobe Acrobat.
   -> Geen licentie? Installeer goedgekeurde lokale tool uit Software Center / Bedrijfsportaal
      of start een standaardaanvraag voor een licentie.
4. NOOIT: Werkdocumenten uploaden naar publieke 'free online PDF' websites.
```

## Voorbeeld

```text output
Ticket M2612-0372 - PDF van 34 MB verkleinen voor verzending naar klant
Situatie:
- Gebruiker wilde een offerte (geëxporteerd vanuit PowerPoint) via een online website verkleinen.

Actie servicedesk:
1. Gebruiker gewaarschuwd geen vertrouwelijke offertes op publieke sites te uploaden.
2. In PowerPoint eerst afbeeldingen gecomprimeerd (Afbeeldingsindeling > Afbeeldingen comprimeren > Web 150 ppi).
3. Daarna opgeslagen als PDF met optie 'Minimale grootte (online publiceren)'.
Resultaat: PDF verkleind van 34 MB naar 2,8 MB met scherp leesbare tekst en grafieken.
```

## Veelvoorkomende fouten

- **Gebruiker zelf een gratis tool van internet laten downloaden**: Zonder beheerrechten lukt dit niet, en ongecontroleerde freeware bevat vaak adware of ongewenste cloud-synchronisatie.
- **Zware scans op 600 dpi in kleur blijven opslaan**: Voor tekstuele documenten is 150 tot 200 dpi in grijswaarden ruim voldoende en vaak 10 keer kleiner.
- **Een gevoelig bestand toch maar op een publieke site testen "omdat het snel moet"**: Als een gebruiker aangeeft dat er al persoonsgegevens zijn geüpload naar een onbekende website, meld dit dan volgens procedure bij de Functionaris Gegevensbescherming / Security.

## Controle achteraf

- Open de verkleinde of samengevoegde PDF en controleer of alle pagina's in de juiste volgorde staan en goed leesbaar zijn.
- Controleer de uiteindelijke bestandsgrootte in Verkenner zodat de e-mail niet alsnog terugkaatst.
- Noteer in het ticket welke goedgekeurde methode is gebruikt en verwijs zo nodig naar het interne kennisartikel voor zelfservice.

---
id: sd-office-donkere-modus-contrast-leesbaarheid
title: Office-thema (Donkere modus vs Licht) aanpassen bij onleesbare e-mails of tabellen
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los slecht leesbare e-mails, zwarte Word-pagina's en onduidelijke Excel-tabellen op door het Office-thema en Windows-contrastinstellingen goed in te stellen.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft 365, Microsoft Outlook, Windows 11]
tags: [donkere modus, dark mode, Office-thema, contrast, leesbaarheid, Outlook, Word, Excel, toegankelijkheid, zwart scherm]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-word-opmaak-verspringt-stijlen-opsomming, sd-powerpoint-presentatorweergave-verkeerd-scherm, servicedesk-office-addin-crash-herstelprocedure]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel gebruikers werken graag in de donkere modus (*Dark Mode*) omdat dit rustiger is voor de ogen, maar lopen in Microsoft 365 soms tegen onleesbare e-mails (donkere tekst op donkere achtergrond), zwarte pagina's in Word of slecht zichtbare celranden in Excel aan. Ook kan een per ongeluk ingeschakeld Windows-contrastthema Office er vreemd laten uitzien. Met deze instructie stel je de leesbaarheid direct goed in.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| E-mail in Outlook heeft onleesbare tekst door donkere achtergrond | Office-thema staat op **Zwart** en externe e-mail gebruikt harde tekstkleuren | Klik in het leesvenster op het **zon-icoon** (*Achtergrond wijzigen*) of schakel over naar thema **Donkergrijs** |
| Pagina in Microsoft Word is helemaal zwart in plaats van wit | Donkere modus voor canvas staat aan in Word | Ga naar tabblad **Beeld > Modi wisselen** of zet in **Opties > Algemeen** het vinkje **Donkere modus nooit gebruiken** aan |
| Alle Office-apps zijn ineens donker na een Windows-update of nieuwe laptop | Office-thema staat op **Systeeminstelling gebruiken** terwijl Windows op Donker staat | Pas **Bestand > Account > Office-thema** aan naar **Kleurrijk**, **Wit** of **Donkergrijs** |
| Extreem felle randen, gele/paarse tekst en rare knoppen in alle programma's | Windows **Contrastthema** (Hoog contrast) is per ongeluk geactiveerd | Schakel contrastthema uit via **Instellingen > Toegankelijkheid > Contrastthema's > Geen** |

## Stappenplan

1. Controleer eerst of Windows zelf op de lichte of donkere modus staat met onderstaand PowerShell-commando (`1` = Licht, `0` = Donker).

```powershell safe
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize" -ErrorAction SilentlyContinue |
  Select-Object AppsUseLightTheme, SystemUsesLightTheme
```

2. Open een willekeurige Office-app (zoals Outlook, Word of Excel) en ga naar **Bestand > Account** (in klassieke Outlook: **Bestand > Office-account**).
3. Kies bij **Office-thema** de gewenste instelling:
   - **Donkergrijs**: Rustige donkere menubalken, terwijl documenten, Excel-cellen en e-mails een heldere witte achtergrond behouden (meest gekozen compromis).
   - **Kleurrijk** of **Wit**: Volledig lichte weergave voor maximale compatibiliteit met tabellen en e-mailopmaak.
   - **Zwart**: Volledige donkere modus inclusief leesvenster en pagina's.
4. Wil de gebruiker **Zwart** behouden, maar één specifieke e-mail in Outlook toch op wit lezen? Klik dan rechtsboven in het leesvenster van die e-mail op het **zon-icoon** (*Achtergrond wijzigen*).
5. Wil de gebruiker in Word wel zwarte menu's maar altijd een **wit blad**? Ga naar **Bestand > Opties > Algemeen**, zoek het onderdeel *Uw exemplaar van Microsoft Office aanpassen* en vink **Donkere modus nooit gebruiken** aan (of klik tijdelijk op **Beeld > Modi wisselen**).
6. Controleer bij afwijkende kleuren in alle applicaties of Windows **Contrastthema's** (`Instellingen > Toegankelijkheid > Contrastthema's`) op **Geen** staat en of **Kleurfilters** (`Win+Ctrl+C`) niet per ongeluk op grijswaarden staan.

## Voorbeeld

```text output
AppsUseLightTheme SystemUsesLightTheme
----------------- --------------------
                0                    0

Ticketnotitie:
- Gebruiker meldde dat tabellen in nieuwsbrieven (Outlook) en Word-documenten onleesbaar zwart waren.
- Windows stond op donkere modus (AppsUseLightTheme = 0) en Office volgde 'Systeeminstelling gebruiken'.
- Office-thema gewijzigd naar 'Donkergrijs' zodat de interface rustig donker blijft, maar e-mails en pagina's wit zijn.
- Gebruiker heeft Outlook, Word en Excel getest: alle tabellen en mails zijn weer scherp leesbaar.
```

## Veelvoorkomende fouten

- **Denken dat een zwart Word-document ook zwart wordt afgedrukt**: De donkere modus is puur een schermweergave; het document wordt nog steeds op wit papier met zwarte tekst geprint, maar gebruikers raken hier vaak door in verwarring.
- **Alleen in Outlook aanpassen en vergeten dat het Office-thema gesynchroniseerd wordt**: Een wijziging via **Bestand > Account > Office-thema** geldt direct voor Word, Excel, PowerPoint én Outlook (en synchroniseert via het Microsoft-account).
- **Nieuwe Outlook voor Windows verwarren met klassieke Outlook**: In de nieuwe Outlook staat de donkere modus onder het tandwiel **Instellingen > Algemeen > Vormgeving** in plaats van onder *Bestand > Office-account*.

## Controle achteraf

- Open samen met de gebruiker zowel een e-mail met een tabel in Outlook als een Word-document en Excel-werkblad om te bevestigen dat het contrast overal prettig en leesbaar is.
- Controleer of eventuele toegankelijkheidsinstellingen (zoals schaalvergroting of nachtlamp) bewust door de gebruiker zijn gekozen voordat je iets wijzigt.
- Sluit het ticket af met een korte uitleg over het verschil tussen thema **Donkergrijs** en **Zwart**.
