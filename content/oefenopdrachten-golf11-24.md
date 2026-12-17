---
id: oefenopdracht-tabletop-ransomware
title: Oefenopdracht: Een tabletopoefening voor een ransomware-incident voorbereiden en uitvoeren
category: oefenopdrachten
subcategory: security
description: De student schrijft een scenario met injects, leidt de oefening en legt verbeterpunten voor het incidentplan vast.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incidentrespons, Ransomware, Tabletop]
tags: [oefenopdracht, oefening, tabletop, ransomware, incidentrespons, scenario]
labs: [Een vergaderruimte of Teams-vergadering met 4 tot 6 deelnemers, het incidentplan van de oefenorganisatie]
wp: [B1-K3-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je bereidt een discussieoefening voor waarin een team zonder echte systemen te raken oefent met een ransomware-incident, en je legt vast wat er in het incidentplan beter kan.

## De opdracht

Gebruik een fictief bedrijf met 80 medewerkers, een Windows-fileserver, Microsoft 365 en een nachtelijke back-up.

1. Schrijf een scenario van maximaal een halve pagina: maandagochtend melden drie medewerkers dat bestanden de extensie .locked hebben en dat er een losgeldbrief op de fileserver staat.
2. Werk minstens vier injects uit, die de oefenleider op vaste momenten voorleest:

| Moment | Inject |
|---|---|
| 09:00 | Drie meldingen bij de servicedesk |
| 09:30 | De back-upserver blijkt ook versleuteld |
| 10:15 | Een journalist belt met vragen |
| 11:00 | Een leverancier meldt verdachte inlogpogingen vanaf jullie account |

3. Wijs rollen toe: oefenleider, incidentcoördinator, technisch specialist, communicatie en een notulist die beslissingen met tijdstip noteert.
4. Voer de oefening uit in maximaal 60 minuten. Stel per inject dezelfde drie vragen: wat doen we nu, wie beslist, wat zeggen we en tegen wie.
5. Bespreek na afloop wat goed ging en wat ontbrak, en koppel elk punt aan een stuk uit het incidentplan.

## Beoordelingscriteria

- Het scenario bevat een duidelijk begin, injects met tijdstip en een verwacht beslismoment per inject.
- Het team bespreekt isoleren van besmette systemen, bewaren van logbestanden, melden van het incident en herstel uit een back-up die niet is aangetast.
- Je noteert of een melding aan de Autoriteit Persoonsgegevens aan de orde is en wie dat beslist.
- Er staan minstens vijf verbeterpunten met een eigenaar en een datum.

## Controle achteraf

Lever het scenario, de notulen en de lijst met verbeterpunten in. Controleer dat elk verbeterpunt een eigenaar heeft en dat je de oefening bij echte systemen nooit hebt uitgevoerd.
---
id: oefenopdracht-wireguard-vpn-twee-hosts
title: Oefenopdracht: Een WireGuard-VPN tussen twee Linux-machines opzetten
category: oefenopdrachten
subcategory: security
description: De student genereert sleutelparen, configureert beide peers en controleert de tunnel met wg show en ping.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [WireGuard, Linux, VPN]
tags: [oefenopdracht, oefening, wireguard, vpn, wg-quick, sleutelpaar]
labs: [Twee Ubuntu Server-VM's in hetzelfde netwerk: vpn-a en vpn-b]
wp: [B1-K1-W2]
status: general
source: WireGuard | https://www.wireguard.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je bouwt een versleutelde tunnel tussen twee Linux-machines en controleert dat verkeer over het tunnelnetwerk 10.10.10.0/24 loopt.

## De opdracht

Neem aan dat vpn-a het LAN-adres 192.168.56.11 heeft en vpn-b 192.168.56.12.

1. Installeer op beide machines het pakket: `sudo apt install wireguard`.
2. Maak op beide machines een sleutelpaar. De private sleutel blijft op de machine zelf.

```bash
umask 077
wg genkey | tee privatekey | wg pubkey > publickey
```

3. Maak op vpn-a het bestand /etc/wireguard/wg0.conf. Vul de sleutels in vanuit de bestanden, nooit uit dit voorbeeld.

```text
[Interface]
Address = 10.10.10.1/24
ListenPort = 51820
PrivateKey = <private sleutel van vpn-a>

[Peer]
PublicKey = <publieke sleutel van vpn-b>
AllowedIPs = 10.10.10.2/32
```

4. Maak op vpn-b hetzelfde bestand met Address 10.10.10.2/24, de eigen private sleutel en als peer de publieke sleutel van vpn-a. Voeg `Endpoint = 192.168.56.11:51820` en `PersistentKeepalive = 25` toe aan de peer.
5. Start de tunnel op beide machines: `sudo wg-quick up wg0`.
6. Controleer de tunnel:

```bash
sudo wg show
ping -c 3 10.10.10.1
```

Voer de ping uit op vpn-b. Staat er bij vpn-b een poort UDP 51820 in de firewall van vpn-a, dan werkt de handshake.

## Beoordelingscriteria

- Het bestand wg0.conf is alleen leesbaar voor root (rechten 600).
- `wg show` toont bij de peer een latest handshake en oplopende transfer-tellers.
- Je legt uit waarom AllowedIPs bepaalt welk verkeer de tunnel in gaat en welke bronadressen worden geaccepteerd.
- Je benoemt dat de publieke sleutel wel gedeeld mag worden en de private sleutel nooit.

## Controle achteraf

Stop de tunnel met `sudo wg-quick down wg0` en ping opnieuw. De ping moet nu mislukken. Verwijder de bestanden privatekey en publickey uit je werkmap als de lab klaar is.
---
id: oefenopdracht-teams-team-kanalen-gast
title: Oefenopdracht: Een Teams-team met kanalen aanmaken en een externe gast toevoegen
category: oefenopdrachten
subcategory: cloud
description: De student richt een projectteam in met standaard- en privékanalen en controleert wat een gast wel en niet kan zien.
kind: template
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Teams, Microsoft 365, Entra ID]
tags: [oefenopdracht, oefening, teams, kanalen, gast, privekanaal]
labs: [Microsoft 365-testtenant met Teams, een extern e-mailadres van een testaccount voor de gast]
wp: [B1-K1-W1]
status: general
source: Microsoft | https://www.microsoft.com/microsoft-teams/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een team voor een project, verdeelt het werk over kanalen en ontdekt wat een externe gast wel en niet te zien krijgt.

## De opdracht

1. Maak in Teams een nieuw team aan met de naam Project Webshop. Kies een privé-team en stel jezelf in als eigenaar.
2. Laat het kanaal Algemeen staan en maak twee kanalen:

| Kanaal | Type | Doel |
|---|---|---|
| Planning | Standaard | Afspraken en deadlines voor iedereen |
| Budget | Privé | Alleen voor eigenaren en de projectleider |

3. Voeg een collega uit de testtenant toe als lid en voeg de projectleider toe aan het privékanaal Budget.
4. Voeg het externe testadres toe als gast via Leden toevoegen. De gast krijgt een uitnodiging per e-mail en moet die accepteren.
5. Post in Planning en in Budget een testbericht en upload in beide kanalen een bestand.
6. Meld je aan als gast, bijvoorbeeld in een privévenster van de browser, en noteer welke kanalen en bestanden je ziet.
7. Maak een tabel met drie rollen (eigenaar, lid, gast) en wat elke rol kan.

## Beoordelingscriteria

- De gast ziet Algemeen en Planning, maar niet het privékanaal Budget.
- Je legt uit dat gasten voor externe toegang in Entra ID als gastaccount verschijnen en dat de beheerder gasttoegang kan beperken.
- Je noemt waarom een privékanaal een eigen SharePoint-site krijgt en bestanden daar apart staan.
- Je legt vast dat een gast alleen toegang krijgt tot de teams waarin hij is toegevoegd.

## Controle achteraf

Controleer in de ledenlijst dat de gast als Gast staat vermeld. Verwijder na afloop het testteam en het gastaccount, zodat er geen externe toegang blijft bestaan.
---
id: oefenopdracht-exchange-transportregel-disclaimer
title: Oefenopdracht: Een transportregel maken die een disclaimer toevoegt aan externe e-mail
category: oefenopdrachten
subcategory: cloud
description: De student maakt in Exchange Online een regel met voorwaarde en uitzondering en test die met interne en externe berichten.
kind: template
platform: Microsoft 365
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Mailflow]
tags: [oefenopdracht, oefening, exchange-online, transportregel, disclaimer, mailflow]
labs: [Microsoft 365-testtenant met twee postvakken en een extern testadres]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/microsoft-365/exchange/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zorgt dat uitgaande berichten naar externe ontvangers een standaardtekst onderaan krijgen, zonder dat interne mail of berichten met een bepaald onderwerp worden aangepast.

## De opdracht

1. Maak verbinding met Exchange Online:

```powershell
Connect-ExchangeOnline
```

2. Maak de regel. Zet de regel eerst in testmodus, zodat je kunt controleren voordat berichten echt worden aangepast.

```powershell
New-TransportRule -Name "Disclaimer extern" `
  -FromScope InOrganization `
  -SentToScope NotInOrganization `
  -ExceptIfSubjectContainsWords "NO-DISCLAIMER" `
  -ApplyHtmlDisclaimerText "<p>Dit bericht is vertrouwelijk. Bent u niet de bedoelde ontvanger, meld dit dan aan de afzender.</p>" `
  -ApplyHtmlDisclaimerLocation Append `
  -ApplyHtmlDisclaimerFallbackAction Wrap `
  -Mode Audit
```

3. Stuur drie berichten vanuit het eerste postvak: naar het tweede postvak (intern), naar het externe testadres, en naar het externe testadres met NO-DISCLAIMER in het onderwerp.
4. Controleer het resultaat in de ontvangen berichten. In testmodus verandert het bericht niet; kijk in het berichtspoor welke regel is geraakt:

```powershell
Get-MessageTrace -SenderAddress <afzender> -StartDate (Get-Date).AddDays(-1) -EndDate (Get-Date)
```

5. Zet de regel daarna aan: `Set-TransportRule "Disclaimer extern" -Mode Enforce`, en stuur de drie berichten opnieuw.

## Beoordelingscriteria

- Alleen het externe bericht zonder NO-DISCLAIMER krijgt de tekst onderaan.
- Het interne bericht blijft ongewijzigd.
- Je legt uit wat Wrap doet als de disclaimer niet in het bericht past, bijvoorbeeld bij versleutelde of ondertekende mail.
- Je noemt waarom een regel in testmodus eerst loont bij een productieomgeving.

## Controle achteraf

Controleer met `Get-TransportRule "Disclaimer extern" | Format-List Name,State,Mode,Priority` dat de regel actief is. Verwijder de regel na de oefening met `Remove-TransportRule`.
---
id: oefenopdracht-entra-sspr-pilotgroep
title: Oefenopdracht: Selfservice-wachtwoordherstel inrichten voor een pilotgroep in Entra ID
category: oefenopdrachten
subcategory: cloud
description: De student schakelt SSPR in voor één groep, kiest verificatiemethoden en test een herstel als pilotgebruiker.
kind: template
platform: Microsoft 365
difficulty: gemiddeld
tech: [Entra ID, SSPR, Microsoft 365]
tags: [oefenopdracht, oefening, entra-id, sspr, wachtwoordherstel, pilot]
labs: [Microsoft 365-testtenant met een geschikte Entra ID-licentie, twee testgebruikers die geen beheerder zijn]
wp: [B1-K2-W1]
status: general
source: Microsoft | https://www.microsoft.com/security/business/microsoft-entra | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laat een kleine groep gebruikers zelf een vergeten wachtwoord herstellen, zodat je de instellingen veilig test voordat je het voor iedereen aanzet.

## De opdracht

1. Maak in Entra ID een beveiligingsgroep SSPR-Pilot en voeg twee testgebruikers toe. Gebruik geen beheerdersaccounts: voor beheerders geldt een eigen, strengere beleidsregel.
2. Open in het Entra-beheercentrum de instelling voor wachtwoordherstel (Password reset) en kies bij Eigenschappen de optie Geselecteerd. Kies de groep SSPR-Pilot.
3. Stel bij Verificatiemethoden in dat twee methoden vereist zijn en kies bijvoorbeeld de Microsoft Authenticator-app en e-mail of sms.
4. Laat bij Registratie toe dat gebruikers zich bij het aanmelden registreren, en stel een herinneringsinterval in.
5. Meld je aan als pilotgebruiker 1 en registreer de methoden via https://aka.ms/ssprsetup.
6. Test het herstel als pilotgebruiker 1 op https://aka.ms/sspr: voer het gebruikersadres in, doorloop de twee controles en kies een nieuw wachtwoord.
7. Probeer hetzelfde met een gebruiker die niet in de groep zit en noteer het resultaat.

## Beoordelingscriteria

- Alleen leden van SSPR-Pilot kunnen het herstel doorlopen.
- Je legt uit waarom je minstens twee methoden vereist en waarom een telefoonnummer of e-mailadres van de gebruiker zelf vooraf geregistreerd moet zijn.
- Je noemt dat wachtwoordterugschrijven nodig is als de gebruiker in een lokale Active Directory staat.
- Je beschrijft hoe de servicedesk meldingen over geblokkeerd herstel afhandelt.

## Controle achteraf

Controleer in de aanmeldingslogboeken en de auditlogboeken van Entra ID dat het wachtwoordherstel van pilotgebruiker 1 is vastgelegd. Zet de instelling na de pilot terug naar Geen of breid uit naar de gewenste groep.
---
id: oefenopdracht-intune-nalevingsbeleid-windows
title: Oefenopdracht: Een nalevingsbeleid voor Windows-apparaten maken in Intune en de status controleren
category: oefenopdrachten
subcategory: cloud
description: De student stelt eisen aan BitLocker, besturingssysteemversie en firewall en verklaart waarom een apparaat niet-conform is.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Intune, Windows 11, BitLocker]
tags: [oefenopdracht, oefening, intune, naleving, bitlocker, firewall]
labs: [Microsoft 365-testtenant met Intune, een Windows 11-VM die in Intune is ingeschreven]
wp: [B1-K1-W3]
status: general
source: Microsoft | https://www.microsoft.com/security/business/microsoft-intune | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een nalevingsbeleid dat bepaalt wanneer een Windows-apparaat als conform telt, wijst het toe aan een groep en leest in Intune af waarom een apparaat afwijkt.

## De opdracht

1. Maak in het Intune-beheercentrum onder Apparaten en Naleving een nieuw beleid voor het platform Windows 10 en hoger.
2. Stel de volgende eisen in:

| Categorie | Instelling | Waarde |
|---|---|---|
| Apparaatstatus | BitLocker vereist | Vereisen |
| Apparaateigenschappen | Minimale versie van het besturingssysteem | 10.0.19045.0 |
| Systeembeveiliging | Firewall | Vereisen |

3. Laat bij Acties voor niet-naleving de standaardactie staan: het apparaat wordt direct als niet-conform gemarkeerd.
4. Wijs het beleid toe aan een groep die de ingeschreven VM bevat.
5. Zet op de VM de firewall tijdelijk uit voor het openbare profiel met `Set-NetFirewallProfile -Profile Public -Enabled False`.
6. Synchroniseer het apparaat vanuit Intune of via Instellingen, Accounts, Toegang tot werk of school, Info, Synchroniseren, en wacht tot de status wijzigt.
7. Open het apparaat in Intune en lees onder Naleving per instelling af welke eis niet is gehaald.
8. Zet de firewall weer aan met `Set-NetFirewallProfile -Profile Public -Enabled True`, synchroniseer opnieuw en controleer of de status terugkeert naar conform.

## Beoordelingscriteria

- Het beleid is toegewezen aan een groep, niet aan alle gebruikers.
- Je laat de status Niet-conform zien met de instelling die de oorzaak is.
- Je legt uit dat een nalevingsbeleid zelf niets afdwingt: het meet alleen, en het resultaat kan voorwaardelijke toegang beïnvloeden.
- Je noemt dat de status pas na een synchronisatie verandert.

## Controle achteraf

De VM staat weer op Conform en de firewall is aan. Noteer hoe lang de statuswijziging duurde.
---
id: oefenopdracht-azure-tags-budgetwaarschuwing
title: Oefenopdracht: Een Azure-resourcegroep met tags en een budgetwaarschuwing inrichten
category: oefenopdrachten
subcategory: cloud
description: De student labelt resources per afdeling en stelt een maandbudget in dat bij 80 procent een melding stuurt.
kind: template
platform: Microsoft Azure
difficulty: beginner
tech: [Microsoft Azure, Azure CLI, Cost Management]
tags: [oefenopdracht, oefening, azure, tags, budget, kosten]
labs: [Azure-abonnement voor oefenen met Azure CLI of Cloud Shell]
wp: [B1-K1-W1]
status: general
source: Microsoft | https://azure.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je richt een resourcegroep in met tags per afdeling en stelt een budget in, zodat een beheerder bij oplopende kosten tijdig een melding krijgt.

## De opdracht

1. Maak een resourcegroep met tags:

```bash
az group create --name rg-oefen-marketing --location westeurope --tags afdeling=marketing kostenplaats=1020
```

2. Maak een goedkope resource aan, bijvoorbeeld een opslagaccount, en geef die dezelfde tags mee. De naam moet wereldwijd uniek zijn.

```bash
az storage account create --name <uniekenaam> --resource-group rg-oefen-marketing --sku Standard_LRS --tags afdeling=marketing kostenplaats=1020
```

3. Controleer de tags: `az group show --name rg-oefen-marketing --query tags`.
4. Open in de Azure-portal Cost Management, kies Budgetten en klik op Toevoegen. Kies bij Bereik de resourcegroep.
5. Stel een maandelijks budget in van 25 euro, kies een begindatum en stel de waarschuwing in:

| Veld | Waarde |
|---|---|
| Type | Werkelijk |
| Percentage van budget | 80 |
| Ontvanger | Je eigen e-mailadres |

6. Open Kostenanalyse, kies Groeperen op tag en selecteer de tag afdeling. Nieuwe kosten verschijnen pas na enkele uren.

## Beoordelingscriteria

- Resourcegroep en resource dragen beide de tags afdeling en kostenplaats.
- Het budget heeft een waarschuwing op 80 procent van het budgetbedrag met een geldige ontvanger.
- Je legt uit dat tags op een resourcegroep niet automatisch op de resources daarin komen en dat Azure Policy dit kan afdwingen.
- Je noemt dat een budget alleen waarschuwt en resources niet stopt.

## Controle achteraf

Controleer dat het budget onder Budgetten bestaat en dat Kostenanalyse op tag filtert. Verwijder daarna alles met `az group delete --name rg-oefen-marketing`. Dit wist de resourcegroep en alle resources erin definitief, dus gebruik het alleen op deze oefengroep.
---
id: oefenopdracht-purview-auditlog-verwijderd-bestand
title: Oefenopdracht: In het Purview-auditlog nagaan wie een bestand in SharePoint heeft verwijderd
category: oefenopdrachten
subcategory: cloud
description: De student zoekt op activiteit, gebruiker en periode in het uniforme auditlog en interpreteert het resultaat.
kind: template
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Purview, SharePoint Online, PowerShell]
tags: [oefenopdracht, oefening, purview, auditlog, sharepoint, onderzoek]
labs: [Microsoft 365-testtenant met auditing aan, een SharePoint-site met testbestanden, een account met auditrechten]
wp: [B1-K3-W2]
status: general
source: Microsoft | https://www.microsoft.com/security/business/microsoft-purview | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een medewerker mist een bestand op een SharePoint-site. Je zoekt in het uniforme auditlog uit wie het bestand wanneer heeft verwijderd.

## De opdracht

1. Verwijder als testgebruiker een bestand Offerte-test.docx uit een documentbibliotheek en noteer het tijdstip. Het log kan enige tijd achterlopen, dus wacht even voordat je zoekt.
2. Open het Purview-portaal en kies Audit. Maak een nieuwe zoekopdracht met een korte periode rond het tijdstip.
3. Kies bij Activiteiten de acties voor het verwijderen van bestanden, bijvoorbeeld Recycled file en Deleted file. Kies zo nodig de testgebruiker bij Gebruikers.
4. Voer de zoekopdracht uit en open het resultaat. Noteer de velden Gebruiker, Activiteit, Item en Datum en tijd.
5. Doe hetzelfde met PowerShell:

```powershell
Connect-ExchangeOnline
Search-UnifiedAuditLog -StartDate (Get-Date).AddDays(-1) -EndDate (Get-Date) `
  -Operations FileRecycled,FileDeleted -UserIds <testgebruiker> -ResultSize 100 |
  Select-Object CreationDate, UserIds, Operations, AuditData
```

6. Lees in het veld AuditData het bestandsadres (ObjectId) en het IP-adres van de gebruiker.
7. Zoek vervolgens in de prullenbak van de site of het bestand te herstellen is.

## Beoordelingscriteria

- Je vindt de gebruiker, het tijdstip en het bestandspad en hebt die vastgelegd.
- Je legt het verschil uit tussen een bestand naar de prullenbak verplaatsen en het definitief verwijderen.
- Je noemt dat een gevonden gebruiker nog niets bewijst over opzet: ook een synchronisatiefout of een gedeelde map kan een bestand weghalen.
- Je beschrijft dat voor zoeken in het auditlog een bepaalde beheerrol nodig is.

## Controle achteraf

Het bestand staat weer op de oorspronkelijke plek na herstel uit de prullenbak, en je hebt je zoekopdracht en bevindingen in een korte notitie vastgelegd.
---
id: oefenopdracht-agenda-delegatie-outlook
title: Oefenopdracht: Agendarechten delegeren aan een secretaresse in Exchange Online
category: oefenopdrachten
subcategory: cloud
description: De student kent gemachtigde-rechten toe via Outlook en PowerShell en controleert dat uitnodigingen bij de gemachtigde binnenkomen.
kind: template
platform: Microsoft 365
difficulty: gemiddeld
tech: [Exchange Online, Outlook, PowerShell]
tags: [oefenopdracht, oefening, exchange-online, agenda, delegatie, gemachtigde]
labs: [Microsoft 365-testtenant met twee postvakken: manager en secretaresse]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://www.microsoft.com/microsoft-365/exchange/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een secretaresse beheert de agenda van een manager. Je kent de juiste rechten toe en controleert dat zij afspraken kan plaatsen en uitnodigingen ontvangt.

## De opdracht

1. Zoek de naam van de agendamap van de manager, want die hangt van de taal af:

```powershell
Connect-ExchangeOnline
Get-MailboxFolderStatistics -Identity manager@<domein> -FolderScope Calendar | Select-Object Name, FolderType
```

2. Geef de secretaresse bewerkrechten met gemachtigdestatus. De vlag Delegate werkt alleen samen met het recht Editor.

```powershell
Add-MailboxFolderPermission -Identity manager@<domein>:\Agenda -User secretaresse@<domein> -AccessRights Editor -SharingPermissionFlags Delegate
```

3. Controleer de rechten: `Get-MailboxFolderPermission -Identity manager@<domein>:\Agenda`.
4. Doe de instelling voor uitnodigingen in Outlook. Open als manager Bestand, Accountinstellingen, Gemachtigdentoegang, kies de secretaresse en schakel in dat zij kopieën van vergaderverzoeken ontvangt.
5. Open als secretaresse de agenda van de manager en maak een afspraak namens de manager.
6. Stuur als derde partij een uitnodiging aan de manager en kijk of die bij de secretaresse binnenkomt.
7. Probeer een privéafspraak van de manager te openen en noteer wat zichtbaar is.

## Beoordelingscriteria

- Het resultaat van stap 3 toont voor de secretaresse het recht Editor met de gemachtigdevlag.
- De afspraak toont de secretaresse als organisator namens de manager.
- Je legt het verschil uit tussen alleen een agendarecht en gemachtigdetoegang.
- Je noemt dat privéafspraken verborgen blijven, tenzij je de vlag CanViewPrivateItems toekent.

## Controle achteraf

Controleer dat de uitnodiging van stap 6 in het postvak van de secretaresse staat. Trek de rechten na afloop in met `Remove-MailboxFolderPermission -Identity manager@<domein>:\Agenda -User secretaresse@<domein>`.
---
id: oefenopdracht-sql-join-meerdere-tabellen
title: Oefenopdracht: Gegevens uit meerdere tabellen combineren met INNER en LEFT JOIN
category: oefenopdrachten
subcategory: applicaties-databases
description: De student schrijft queries over klanten, orders en producten en verklaart het verschil in uitkomst tussen INNER en LEFT JOIN.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SQL, INNER JOIN, LEFT JOIN]
tags: [oefenopdracht, oefening, sql, join, inner-join, left-join]
labs: [Een database met SQLite, MySQL, PostgreSQL of SQL Server]
wp: [B1-K1-W2]
status: general
source: ISO/IEC 9075 | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je combineert gegevens uit drie tabellen met joins en laat zien waarom INNER JOIN en LEFT JOIN verschillende aantallen rijen opleveren.

## De opdracht

1. Maak de tabellen en vul ze met testgegevens:

```sql
CREATE TABLE klanten (klant_id INT PRIMARY KEY, naam VARCHAR(50));
CREATE TABLE producten (product_id INT PRIMARY KEY, productnaam VARCHAR(50), prijs DECIMAL(8,2));
CREATE TABLE orders (order_id INT PRIMARY KEY, klant_id INT, product_id INT, aantal INT);

INSERT INTO klanten VALUES (1,'Jansen'),(2,'De Vries'),(3,'Bakker');
INSERT INTO producten VALUES (10,'Toetsenbord',25.00),(20,'Muis',12.50);
INSERT INTO orders VALUES (100,1,10,2),(101,1,20,1),(102,2,10,1);
```

2. Schrijf een INNER JOIN die klantnaam, productnaam en aantal toont:

```sql
SELECT k.naam, p.productnaam, o.aantal
FROM orders o
INNER JOIN klanten k ON k.klant_id = o.klant_id
INNER JOIN producten p ON p.product_id = o.product_id;
```

3. Schrijf een LEFT JOIN vanuit klanten, zodat ook klanten zonder order verschijnen:

```sql
SELECT k.naam, o.order_id
FROM klanten k
LEFT JOIN orders o ON o.klant_id = k.klant_id;
```

4. Pas de query aan zodat alleen klanten zonder orders overblijven: voeg `WHERE o.order_id IS NULL` toe.
5. Bereken per klant de totale orderwaarde met een join over de drie tabellen, `SUM(o.aantal * p.prijs)` en `GROUP BY k.naam`.
6. Noteer bij elke query het aantal rijen.

## Beoordelingscriteria

- De INNER JOIN levert 3 rijen en Bakker komt er niet in voor.
- De LEFT JOIN levert 4 rijen en toont Bakker met NULL bij order_id.
- Je legt uit dat INNER JOIN alleen rijen met een match in beide tabellen geeft en LEFT JOIN alle rijen uit de linkertabel behoudt.
- Je legt uit waarom een voorwaarde in WHERE op de rechtertabel een LEFT JOIN kan laten werken als INNER JOIN.

## Controle achteraf

Controleer dat de totaalwaarde voor Jansen 62,50 is (2 x 25,00 plus 12,50) en voor De Vries 25,00. Verwijder de tabellen daarna met `DROP TABLE` voor elk van de drie tabellen; dit wist ze definitief, dus doe dit alleen in de oefendatabase.
