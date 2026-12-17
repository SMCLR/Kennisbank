---
id: sd-servicedesk-gesprekken-opnemen-avg
title: Gesprekken opnemen op de servicedesk: melden, doel en bewaartermijn
category: servicedesk
subcategory: Privacy en ethiek
description: Wat de AVG vraagt als telefoongesprekken met de servicedesk voor kwaliteit of training worden opgenomen.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [AVG, Telefonie]
tags: [gesprekken opnemen, avg, privacy, bewaartermijn, kwaliteit, training, informatieplicht, servicedesk]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Autoriteit Persoonsgegevens | https://autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een opgenomen telefoongesprek bevat persoonsgegevens: de stem, de naam, vaak ook details over een incident. Met dit artikel weet je wat je een beller vertelt en welke afspraken er achter de schermen horen te liggen. De juridische beoordeling blijft bij de functionaris gegevensbescherming (FG) of privacyofficer van je organisatie.

## Wat de AVG van je vraagt

| Onderwerp | Wat je regelt | Praktijkvoorbeeld |
| :--- | :--- | :--- |
| Doel | Vooraf vastleggen waarom je opneemt | Kwaliteitsbewaking en training van medewerkers |
| Grondslag | Een geldige reden voor de verwerking | Gerechtvaardigd belang, getoetst door de FG |
| Informatieplicht | De beller vooraf informeren | Melding in het keuzemenu van de telefooncentrale |
| Bewaartermijn | Zo kort mogelijk bewaren | Een korte, vaste termijn in het beleid, daarna automatisch verwijderen |
| Toegang | Alleen bevoegden beluisteren | Teamleider en kwaliteitsmedewerker, met logging |
| Beveiliging | Opnames niet vrij kopieerbaar | Opslag in de telefoonomgeving, geen losse downloads |

## Wat je tegen de beller zegt

Een melding aan het begin van het gesprek is de basis. Komt een beller bij een medewerker uit en vraagt die of het gesprek wordt opgenomen, geef dan een eerlijk antwoord:

```text safe
Dit gesprek wordt opgenomen om onze dienstverlening te controleren
en medewerkers op te leiden. De opname wordt na de vastgestelde
bewaartermijn verwijderd. Meer informatie staat in ons privacybeleid.
```

## Aandachtspunten

- Medewerkers worden ook opgenomen. Bij het vaststellen van zo'n regeling kan instemming van de ondernemingsraad nodig zijn; vraag dat na bij HR.
- Laat een beller geen wachtwoorden, pincodes of bsn uitspreken. Kies voor een andere route, zoals een beveiligde ticketlink.
- Vraagt een beller om inzage of verwijdering van een opname, behandel dat dan als privacyverzoek en stuur het door naar de FG. Beloof zelf niets.
- Een opname gebruik je alleen voor het genoemde doel. Een opname delen als grap of voorbeeld is niet toegestaan.

## Controle achteraf

- Controleer of de melding in het keuzemenu klopt met het privacybeleid.
- Vraag de telefoonbeheerder wat de ingestelde bewaartermijn is en of verwijdering automatisch gebeurt.
- Noteer bij een verzoek van een beller het tijdstip en het nummer, en geef het door aan de FG.
---
id: sd-verdachte-sms-smishing-melden
title: Verdachte sms met werkgerelateerde link (smishing) melden en afhandelen
category: servicedesk
subcategory: Security voor gebruikers
description: Hoe de servicedesk een smishingmelding opvangt en de gebruiker adviseert.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Smishing, Mobiele apparaten, Microsoft Entra ID]
tags: [smishing, sms, phishing, mobiel, melding, wachtwoord resetten, incident, servicedesk]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Smishing is phishing via sms of een chatapp. De berichten lijken van de werkgever, bijvoorbeeld "uw account verloopt, log hier in". Omdat het bericht op een telefoon binnenkomt, zien mailfilters het niet. De servicedesk is dan vaak de eerste die ervan hoort.

## Eerste vragen aan de gebruiker

| Vraag | Waarom |
| :--- | :--- |
| Heb je op de link geklikt? | Bepaalt of het een melding of een incident is |
| Heb je iets ingevuld, zoals een wachtwoord of code? | Dan is het account mogelijk overgenomen |
| Op welk apparaat, privé of zakelijk? | Bepaalt wie de vervolgstappen oppakt |
| Kun je een schermafbeelding sturen? | Toont de afzender en de link zonder erop te klikken |

## Stappen

1. Vraag de gebruiker niet om de link door te sturen als tekst. Een schermafbeelding is veiliger.
2. Heeft de gebruiker niet geklikt: laat het bericht verwijderen en het nummer blokkeren. Registreer de melding als beveiligingssignaal.
3. Heeft de gebruiker wel geklikt maar niets ingevuld: laat de browser sluiten en controleer of er geen app is geïnstalleerd.
4. Heeft de gebruiker inloggegevens ingevuld: behandel dit als beveiligingsincident. Reset direct het wachtwoord, trek actieve sessies in en meld het aan het securityteam.

```text caution
Schakel bij een vermoeden van overname het account niet alleen uit.
Bewaar eerst de schermafbeelding en noteer tijdstip en domeinnaam
van de link, zodat het securityteam de aanval kan nalopen.
```

## Advies aan de gebruiker

- Klik nooit op links in onverwachte berichten; open de dienst zelf via een bekende app of favoriet.
- Je werkgever vraagt nooit per sms om je wachtwoord of een MFA-code.
- Geef een MFA-code nooit door, ook niet aan iemand die zegt van de servicedesk te zijn.

## Controle achteraf

- Controleer in het aanmeldlogboek van de identiteitsdienst of er na de melding vreemde aanmeldingen zijn geweest.
- Controleer of het ticket de afzender, de domeinnaam en de beslissing bevat.
- Deel bij meerdere meldingen een waarschuwing met het securityteam, zodat collega's gewaarschuwd kunnen worden.
---
id: sd-gevonden-usb-stick-afhandelen
title: Gevonden of ongevraagd ontvangen USB-stick veilig afhandelen
category: servicedesk
subcategory: Security voor gebruikers
description: Waarom je een onbekende USB-stick nooit aansluit en hoe je hem inneemt en meldt.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [USB, Endpoint-beveiliging]
tags: [usb-stick, onbekend apparaat, social engineering, badusb, melding, security, servicedesk]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een USB-stick op de parkeerplaats, in de brievenbus of bij een pakket is een bekende aanvalsmethode. Zo'n stick kan malware bevatten, of zich als toetsenbord voordoen en zelf commando's typen. Sluit hem daarom nooit aan om te kijken van wie hij is.

## Wat er mis kan gaan

| Type stick | Gevolg bij aansluiten |
| :--- | :--- |
| Opslag met besmette bestanden | Een document of snelkoppeling start malware |
| Stick die zich als toetsenbord meldt | Voert zonder tussenkomst toetsaanslagen uit |
| Stick met autorun of verborgen opslag | Kan software installeren op een ongepatchte pc |

## Stappen voor de servicedesk

1. Vraag de melder de stick niet aan te sluiten en niet door te geven aan collega's.
2. Laat de stick in een dichte envelop of zak bewaren. Noteer waar, wanneer en door wie hij is gevonden.
3. Neem de stick in via de afgesproken route, bijvoorbeeld de beveiliging of het securityteam.
4. Maak een ticket aan met de categorie beveiligingsmelding. Voeg een foto van de stick toe, zonder deze aan te sluiten.
5. Laat onderzoek over aan het securityteam. Dit gebeurt op een geïsoleerd testsysteem, niet op een werkplek.

## Was de stick al aangesloten?

Dan is het een incident. Haal de pc direct van het netwerk, laat hem aan staan en meld het aan het securityteam.

```text caution
Sluit een stick nooit zelf aan op een servicedeskpc om "even te kijken".
Ook formatteren is geen veilige stap: een stick die zich als toetsenbord
voordoet, wordt door formatteren niet onschadelijk gemaakt.
```

## Voorkomen

- Maak medewerkers bekend met de regel: onbekende stick betekent melden, niet aansluiten.
- Laat het beheer USB-opslag blokkeren of beperken waar dat past bij het beleid.
- Een eigen stick van een collega met een zakelijke reden volgt de gewone uitgifteprocedure.

## Controle achteraf

- Controleer of de stick zonder aansluiting is overgedragen en of het ticket de herkomst bevat.
- Vraag de melder of de stick daarvoor toch is aangesloten en leg het antwoord vast.
- Bespreek de melding met het securityteam als er in dezelfde week meerdere sticks zijn gevonden.
---
id: sd-lokale-beheerdersrechten-verzoek
title: Verzoek om lokale beheerdersrechten afhandelen: risico's en alternatieven
category: servicedesk
subcategory: Security voor gebruikers
description: Hoe je zo'n verzoek beoordeelt en welke alternatieven zoals Software Center er zijn.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, Least privilege, Software Center]
tags: [beheerdersrechten, lokale administrator, least privilege, software installeren, uitzondering, servicedesk]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers vragen regelmatig om lokale beheerdersrechten, meestal om software te installeren of een driver bij te werken. Zulke rechten vergroten het risico: malware die onder die gebruiker draait, kan dan het hele toestel overnemen. Het uitgangspunt is least privilege: iemand krijgt alleen wat nodig is.

## Eerst uitzoeken wat de gebruiker wil

| Vraag | Mogelijke oplossing |
| :--- | :--- |
| Welke software moet er komen? | Staat het al in Software Center of Bedrijfsportal? |
| Is het een standaardprogramma? | Aanvragen als applicatiepakket via het beheerteam |
| Is het een eenmalige installatie? | Installatie op afstand door de servicedesk of techniek |
| Moet de gebruiker vaak instellingen wijzigen? | Beleid of een ingerichte tool in plaats van beheerrechten |
| Is het voor ontwikkelwerk? | Aparte afspraak met beheer, bijvoorbeeld een testomgeving |

## Afhandelen

1. Vraag naar het doel, niet naar het middel: "wat wil je bereiken?"
2. Controleer of er een alternatief is: zelfbedieningsportaal, aanvraag, installatie door de servicedesk.
3. Is er echt een uitzondering nodig, leg die dan vast in een ticket met motivering, goedkeuring van de leidinggevende en een einddatum.
4. Laat de goedkeuring door de eigenaar van de beveiliging of het beheerteam geven, niet door de servicedeskmedewerker alleen.

Controleer na de wijziging met een standaardcommando wie lokale beheerder is:

```powershell safe
# Toon de leden van de lokale groep Administrators
Get-LocalGroupMember -Group "Administrators"
```

## Risico's om uit te leggen

- Een phishingbijlage kan met beheerrechten diepere schade aanrichten.
- Beheerders kunnen beveiligingsprogramma's uitschakelen, vaak zonder dat ze het merken.
- Verhoogde rechten maken het toestel moeilijker te beheren en te herstellen.

## Controle achteraf

- Controleer of de uitzondering een einddatum heeft en dat die in de agenda of het ticket staat.
- Laat de rechten na afloop weghalen en bevestig met `Get-LocalGroupMember` dat de gebruiker er niet meer in staat.
- Leg de oplossing vast als alternatief, zodat een volgende vraag sneller zonder beheerrechten kan worden opgelost.
---
id: sd-wachtwoorden-opslaan-browser-beleid
title: Wachtwoorden opslaan in de browser: beleid en risico's uitleggen aan gebruikers
category: servicedesk
subcategory: Security voor gebruikers
description: Uitleg waarom browseropslag soms is uitgeschakeld en wat de veilige alternatieven zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Microsoft Edge, Chrome, Wachtwoordmanager]
tags: [wachtwoorden, browser, wachtwoordmanager, beleid, mfa, opslaan, servicedesk]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers merken dat hun browser de vraag "wachtwoord opslaan?" niet meer toont en bellen daarover. Het beheer heeft dit vaak bewust uitgeschakeld. Je legt dan rustig uit waarom en wijst op een alternatief.

## Waarom organisaties dit uitschakelen

| Risico | Uitleg |
| :--- | :--- |
| Gedeeld apparaat of profiel | Wie het toestel overneemt, ziet opgeslagen inlogs |
| Malware | Infostealers richten zich op de opslag van browsers |
| Privé en werk door elkaar | Een privéaccount synchroniseert zakelijke wachtwoorden naar privéapparaten |
| Geen controle | De organisatie kan niet zien welke wachtwoorden hergebruikt of zwak zijn |

Dit is dus een beleidskeuze. Het is geen storing en de servicedesk hoeft het niet te herstellen.

## Wat je de gebruiker uitlegt

1. Het beleid geldt voor zakelijke accounts; hoe privégebruik is geregeld, staat in het beleid.
2. Een wachtwoordmanager is veiliger, omdat de kluis versleuteld is en met een hoofdwachtwoord en meestal MFA wordt geopend.
3. Gebruik per dienst een uniek wachtwoord. Een lang wachtwoord of wachtzin is beter dan een kort wachtwoord met tekens.
4. Gebruik waar mogelijk single sign-on: dan hoeft de gebruiker voor veel applicaties niets te onthouden.

## Wat je niet doet

- Vraag de gebruiker niet om wachtwoorden te noemen of te delen.
- Zet de instelling niet uit via een omweg, zoals een lokale registerwijziging, zonder goedkeuring van het beheer.
- Raad geen eigen gekozen wachtwoordtool aan als de organisatie een standaardoplossing heeft.

```text safe
Uitleg voor de gebruiker:
"Het opslaan van wachtwoorden in de browser staat uit om je zakelijke
accounts te beschermen. Je kunt de goedgekeurde wachtwoordmanager
gebruiken. Ik help je graag met de eerste keer inloggen."
```

## Controle achteraf

- Controleer of de gebruiker toegang heeft tot de goedgekeurde wachtwoordmanager of SSO.
- Vraag of de gebruiker nog wachtwoorden in de browser had en laat ze overzetten, zonder dat je ze zelf ziet.
- Meld het in het ticket als de gebruiker een goede reden voor een uitzondering opgeeft, zodat het beheer het kan beoordelen.
---
id: sd-mijn-apps-portaal-uitleggen
title: Het Mijn apps-portaal uitleggen: zakelijke applicaties vinden en starten
category: servicedesk
subcategory: Accounts en toegang
description: Hoe gebruikers via myapps.microsoft.com hun SSO-applicaties vinden en toegang aanvragen.
kind: concept
platform: Microsoft 365 / Microsoft Entra ID
difficulty: beginner
tech: [Microsoft Entra ID, Single sign-on, Mijn apps]
tags: [mijn apps, myapps, sso, applicaties, toegang aanvragen, entra id, portaal, servicedesk]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Mijn apps-portaal is één startpagina voor alle zakelijke applicaties waar een gebruiker met zijn werkaccount bij kan. Leg het uit, zodat gebruikers zelf een applicatie vinden en niet voor elke link bellen.

## Hoe je het portaal gebruikt

1. Ga naar `https://myapps.microsoft.com` in een browser.
2. Meld je aan met het werkaccount en bevestig zo nodig met MFA.
3. Je ziet tegels van de applicaties die aan jouw account zijn toegewezen.
4. Klik op een tegel: de applicatie opent en je wordt via SSO aangemeld, zonder een apart wachtwoord.

Ontbreekt een tegel, dan is de applicatie niet aan het account toegewezen. Wat je dan doet, hangt af van de inrichting:

| Situatie | Actie |
| :--- | :--- |
| Tegel ontbreekt, applicatie is nieuw voor de gebruiker | Toegang aanvragen via het aanvraagproces van de organisatie |
| Tegel is aanwezig, maar aanmelden mislukt | Controleer of het account is geblokkeerd of de MFA-methode werkt |
| Tegel ontbreekt na een functiewijziging | Controleer of de groepslidmaatschappen zijn bijgewerkt |
| Applicatie vraagt toch om een eigen wachtwoord | Niet alle applicaties zijn aan SSO gekoppeld; vraag het applicatiebeheer |

## Toegang aanvragen

Toegang wordt meestal gegeven via een groepslidmaatschap of een goedkeuringsproces. Vraag de gebruiker voor het ticket:

- naam van de applicatie en de reden van de aanvraag;
- de leidinggevende die de aanvraag goedkeurt;
- tot wanneer de toegang nodig is, als dat tijdelijk is.

Als servicedesk wijs je zelf geen rechten toe zonder goedkeuring volgens de procedure.

## Tips voor gebruikers

- Zet de pagina als favoriet of als bladwijzer in de browser.
- Het portaal laat alleen zien wat de gebruiker mag; een tegel zegt niets over de rechten binnen de applicatie.
- Zoeken kan in het portaal als er veel tegels zijn.

## Controle achteraf

- Laat de gebruiker de applicatie via het portaal openen en bevestig dat die zonder extra wachtwoord start.
- Controleer of het ticket de naam van de applicatie en de goedkeurder bevat.
- Noteer een ontbrekende tegel als verbeterpunt als het vaker voorkomt.
---
id: sd-contactgegevens-adresboek-wijzigen
title: Telefoonnummer, functie of afdeling in het adresboek laten wijzigen
category: servicedesk
subcategory: Accounts en toegang
description: Waar deze gegevens vandaan komen en via welk proces een wijziging wordt doorgevoerd.
kind: procedure
platform: Microsoft 365 / Active Directory
difficulty: beginner
tech: [Active Directory, Microsoft Entra ID, Outlook]
tags: [adresboek, telefoonnummer, functie, afdeling, hr-bron, directory, synchronisatie, servicedesk]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een collega ziet een oud telefoonnummer, een verkeerde functie of een afdeling die niet meer klopt in Outlook of Teams. Het adresboek is geen losse lijst: de gegevens komen uit de directory en worden daar vaak niet door de servicedesk bijgehouden. Weet waar de bron zit, anders pas je het één keer aan en is het de volgende dag weer terug.

## Waar de gegevens vandaan komen

| Gegeven | Meestal bron | Wie past aan |
| :--- | :--- | :--- |
| Functie, afdeling, leidinggevende | HR-systeem | HR of de leidinggevende |
| Zakelijk telefoonnummer | Telefoniebeheer of directory | Servicedesk of telefoniebeheer |
| Mobiel nummer | Directory of zelf ingevuld | Gebruiker of beheer, volgens beleid |
| Kantoorlocatie | HR of facilitair | Facilitair of HR |

Welke bron geldt, verschilt per organisatie. Vraag het na bij het beheerteam voordat je belooft dat iets wordt aangepast.

## Stappen

1. Noteer welk veld niet klopt en wat de juiste waarde is.
2. Zoek de bron: komt de waarde uit HR, dan verwijs je de aanvraag naar HR met het ticketnummer.
3. Is de directory de bron, pas het dan aan via het beheerproces. Bij een lokaal Active Directory kan een beheerder het attribuut controleren:

```powershell safe
# Toon contactgegevens van een gebruiker in Active Directory
Get-ADUser -Identity j.devries -Properties telephoneNumber, title, department |
    Select-Object Name, telephoneNumber, title, department
```

4. Na een wijziging in een lokale directory duurt het even voordat die naar de cloud is gesynchroniseerd. Zeg de gebruiker dat het niet direct zichtbaar is.
5. Outlook gebruikt een zwevende kopie van het adresboek. Een wijziging is soms pas na enige tijd of na een nieuwe synchronisatie zichtbaar.

## Wat je niet doet

- Gegevens van een ander wijzigen zonder aanvraag van de eigenaar of HR.
- Een afwijkende waarde in de directory aanpassen als HR de bron is; de wijziging wordt dan overschreven.

## Controle achteraf

- Controleer na de synchronisatietijd of de waarde in Outlook en Teams is bijgewerkt.
- Vraag de gebruiker te bevestigen dat het nummer of de functie klopt.
- Leg in het ticket vast welke bron is gebruikt, zodat de volgende melding sneller gaat.
---
id: sd-profielfoto-microsoft-365-wijzigen
title: Profielfoto in Microsoft 365 en Teams wijzigen of laten verwijderen
category: servicedesk
subcategory: Accounts en toegang
description: Hoe gebruikers hun foto aanpassen en wat te doen als beleid dit blokkeert.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft 365, Microsoft Teams, Outlook]
tags: [profielfoto, microsoft 365, teams, outlook, privacy, beleid, avatar, servicedesk]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers willen hun foto wijzigen, of juist weghalen. Een profielfoto verschijnt op meerdere plekken: in Outlook, Teams, SharePoint en OneDrive. Weet daarom hoe dit werkt en waar een beperking vandaan kan komen.

## Foto wijzigen door de gebruiker

1. Open Microsoft 365 in een browser en klik rechtsboven op de profielfoto of initialen.
2. Kies het eigen account en klik op de foto om die te wijzigen.
3. Kies een afbeelding van het apparaat en sla de wijziging op.
4. Wacht even: de nieuwe foto verschijnt niet overal tegelijk.

De exacte menunamen kunnen verschillen per versie van Microsoft 365. Kijk bij twijfel op de pagina van de leverancier.

## Als het niet lukt

| Situatie | Waarschijnlijke oorzaak | Wat je doet |
| :--- | :--- | :--- |
| Foto wijzigen kan niet | Beleid van de organisatie blokkeert het | Leg uit dat dit een bewuste keuze is; verwijs naar HR of beheer |
| Nieuwe foto zichtbaar in de browser, niet in Teams | Teams en Outlook verversen traag | Laat de gebruiker de app volledig afsluiten en opnieuw starten, en geef het enkele uren |
| Foto is te groot of heeft een verkeerd formaat | Bestandsbeperking | Laat een kleinere, vierkante afbeelding kiezen |
| Oude foto blijft staan bij collega's | Cache van de client | Collega's zien de nieuwe foto na verloop van tijd vanzelf |

## Foto laten verwijderen

Wil de gebruiker de foto weg, bijvoorbeeld om privacyredenen, dan kan dat meestal via dezelfde pagina. Is er beleid dat een foto verplicht stelt of vanuit HR wordt geleverd, dan verwijst de servicedesk naar HR. Een verzoek op grond van de AVG gaat naar de functionaris gegevensbescherming.

## Wat je niet doet

- Een foto van een ander uploaden zonder diens medewerking.
- Een beleidsinstelling omzeilen om een uitzondering te maken.

## Controle achteraf

- Laat de gebruiker controleren of de foto in Outlook en Teams is bijgewerkt of verwijderd.
- Controleer of het ticket de reden bevat als het beleid de wijziging blokkeerde.
- Heb je doorverwezen naar HR of de FG, noteer dan het ticketnummer van die doorverwijzing.
---
id: sd-extra-e-mailadres-alias-aanvragen
title: Extra e-mailadres (alias) aanvragen en uitleggen aan een gebruiker
category: servicedesk
subcategory: E-mail en Outlook
description: Wat een alias is, hoe die wordt aangevraagd en waarom je er standaard niet vanuit verzendt.
kind: concept
platform: Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Outlook]
tags: [alias, e-mailadres, proxyadres, primair adres, exchange online, afzender, servicedesk]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een alias is een extra e-mailadres bij dezelfde mailbox. Post die naar het alias gaat, komt in dezelfde inbox binnen. Gebruikers vragen dit aan voor een functienaam (zoals info@), een gewijzigde achternaam of een oud adres dat blijft werken.

## Wat een alias wel en niet doet

| Eigenschap | Alias |
| :--- | :--- |
| Ontvangen | Berichten aan het alias komen in de eigen mailbox |
| Verzenden | Standaard gaat verzonden mail van het primaire adres; de ontvanger ziet dat adres |
| Eigen inbox | Nee, alias en primair adres delen één mailbox |
| Wachtwoord | Geen apart wachtwoord |
| Domein | Het domein moet in de organisatie bekend zijn |

Voor een adres waar meerdere mensen aan werken, is een gedeelde mailbox beter dan een alias op een persoonlijke mailbox.

## Aanvragen

Leg bij de aanvraag vast:

- het gewenste adres, bijvoorbeeld `functienaam@contoso.nl`;
- voor wie het is en of het tijdelijk is;
- goedkeuring van de leidinggevende of van de eigenaar van het domeinbeheer.

Controleer eerst of het adres niet al in gebruik is. Een beheerder kan het alias toevoegen in het beheerportaal of met PowerShell:

```powershell caution
# Voeg een extra adres toe, het primaire adres blijft ongewijzigd
Set-Mailbox -Identity j.devries@contoso.nl -EmailAddresses @{add="functie@contoso.nl"}
```

Controleer daarna de adressen van de mailbox:

```powershell safe
# Toon alle adressen van de mailbox; het primaire adres staat als SMTP: (hoofdletters)
(Get-Mailbox -Identity j.devries@contoso.nl).EmailAddresses
```

## Uitleg aan de gebruiker

- Mail naar het alias komt zonder extra stap binnen.
- Antwoorden gaan vanaf het primaire adres, tenzij de organisatie het verzenden vanaf een alias heeft ingericht.
- Het alias kan na toevoegen even duren voordat het overal werkt.

## Controle achteraf

- Laat een collega een testbericht naar het alias sturen en bevestig dat het binnenkomt.
- Controleer met `Get-Mailbox` dat het alias in de lijst staat en het primaire adres ongewijzigd is.
- Noteer de goedkeurder en de einddatum, als die er is, in het ticket.
---
id: sd-gedeelde-mailbox-aanvragen
title: Nieuwe gedeelde mailbox aanvragen: eigenaar, leden en rechten vastleggen
category: servicedesk
subcategory: E-mail en Outlook
description: Welke gegevens je bij de aanvraag uitvraagt en hoe je eigenaarschap borgt.
kind: procedure
platform: Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Outlook]
tags: [gedeelde mailbox, shared mailbox, eigenaar, leden, send as, full access, rechten, servicedesk]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gedeelde mailbox is een postbus waar meerdere mensen bij kunnen, zoals `klantenservice@contoso.nl`. Een goede aanvraag voorkomt dat de mailbox later zonder eigenaar blijft en dat er te veel mensen bij kunnen.

## Gegevens bij de aanvraag

| Gegeven | Waarom |
| :--- | :--- |
| Naam en gewenst e-mailadres | Moet uniek zijn en passen bij de naamgeving |
| Eigenaar | Eén persoon die verantwoordelijk is voor de leden en de inhoud |
| Leden | Wie de mailbox mag lezen |
| Verzenden | Moeten leden als de mailbox kunnen verzenden of namens de mailbox |
| Doel | Bepaalt of een gedeelde mailbox of een groep beter past |
| Bewaren | Eisen aan bewaartermijn of archivering |

Een gedeelde mailbox heeft geen eigen licentie nodig zolang de grootte binnen de limiet blijft; controleer de actuele voorwaarden bij de leverancier.

## Aanmaken en rechten

Een beheerder maakt de mailbox aan en kent rechten toe. Dit gaat via het beheerportaal of via PowerShell:

```powershell caution
# Maak een gedeelde mailbox aan
New-Mailbox -Shared -Name "Klantenservice" -DisplayName "Klantenservice" -PrimarySmtpAddress klantenservice@contoso.nl

# Lezen en beheren van de mailbox
Add-MailboxPermission -Identity klantenservice@contoso.nl -User j.devries@contoso.nl -AccessRights FullAccess -AutoMapping $true

# Verzenden als de mailbox
Add-RecipientPermission -Identity klantenservice@contoso.nl -Trustee j.devries@contoso.nl -AccessRights SendAs
```

Meld je met een gewoon beheerdersaccount aan; gebruik geen persoonlijk wachtwoord in een script.

## Eigenaarschap borgen

- Leg de eigenaar vast in het ticket en in de beschrijving van de mailbox.
- Spreek een controle van de ledenlijst af, bijvoorbeeld elk jaar of bij personeelswisselingen.
- Zorg dat bij vertrek van de eigenaar een opvolger wordt aangewezen.
- Geef leden geen rechten die ze niet nodig hebben: lezen is iets anders dan verzenden.

## Controle achteraf

- Controleer de rechten met `Get-MailboxPermission -Identity klantenservice@contoso.nl`.
- Laat een lid bevestigen dat de mailbox in Outlook verschijnt; dat kan even duren.
- Test of een bericht als de mailbox kan worden verzonden, als dat is aangevraagd.
- Noteer eigenaar, leden en datum van de volgende controle in het ticket.
