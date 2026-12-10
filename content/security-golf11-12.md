---
id: wildcardcertificaten-gemak-versus-risico
title: Wildcardcertificaten: gemak afwegen tegen risico
category: security
subcategory: pki
description: Een gedeelde wildcardsleutel op veel servers vergroot het risico, en losse certificaten zijn vaak de betere keuze.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PKI, TLS, OpenSSL]
tags: [wildcardcertificaat, privésleutel, tls, subdomein, certificaatbeheer, pki, risicoafweging, openssl]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wildcardcertificaat, bijvoorbeeld voor *.bedrijf.example, dekt alle subdomeinen van één niveau. Dat is handig omdat je één certificaat op veel servers kunt gebruiken. De bijbehorende privésleutel wordt dan ook op al die servers gekopieerd. Dit artikel legt uit welk risico dat oplevert en hoe je kiest tussen één wildcard en losse certificaten.

## Waarom één sleutel zoveel risico geeft

Een certificaat is niet veiliger dan de bijbehorende geheime privésleutel. Zodra die sleutel op tien servers staat, zijn er tien plekken waar hij kan lekken. Een kopie op een testserver of een oude back-up wordt vaak vergeten. Een aanvaller die één webserver compromitteert, kan zich met die sleutel voordoen als elk gedekt subdomein. Kan hij ook het netwerkverkeer of de DNS beïnvloeden, dan kan hij verbindingen onderscheppen.

| Situatie | Advies |
| :--- | :--- |
| Meerdere hosts in één beheerde zone met dezelfde eigenaar | Wildcard kan, met de sleutel in beveiligde opslag |
| Publieke dienst naast een interne beheeromgeving | Losse certificaten |
| Hosts van leveranciers of andere partijen | Losse certificaten, de wildcardsleutel nooit delen |
| Apparaten met weinig beveiliging | Losse certificaten met een korte looptijd |

## Dekking controleren

Controleer welke namen een certificaat werkelijk dekt voordat je het uitrolt:

```bash
openssl x509 -in <certificaat.pem> -noout -subject -enddate -ext subjectAltName
```

Voorbeelduitvoer:

```text
subject=CN = *.intranet.bedrijf.example
notAfter=Mar  1 12:00:00 2027 GMT
X509v3 Subject Alternative Name:
    DNS:*.intranet.bedrijf.example
```

Let op: een wildcard dekt het hoofddomein zelf niet (bedrijf.example) en ook geen diepere niveaus zoals a.b.bedrijf.example. Die moet je apart opnemen of met een eigen certificaat afdekken.

## Stappen om het risico te beperken

1. Maak een lijst van alle servers die de wildcardsleutel gebruiken.
2. Controleer dekking, geldigheid en de subject alternative names.
3. Bewaar de privésleutel op een beveiligde plek en beperk wie hem kan lezen.
4. Genereer bij een lek een nieuwe privésleutel, vraag een nieuw certificaat aan, rol het uit op alle servers en laat het oude certificaat door de certificaatautoriteit intrekken.

## Veelgemaakte fouten

- De sleutel kopiëren naar test- of ontwikkelomgevingen.
- Aannemen dat de wildcard ook het hoofddomein of diepere subdomeinen dekt.
- Het certificaat vervangen maar de oude sleutel op servers laten staan.

## Controle achteraf

- Controleer per server welk certificaat daadwerkelijk wordt aangeboden:

```bash
openssl s_client -connect <host>:443 -servername <host> </dev/null | openssl x509 -noout -subject -enddate -ext subjectAltName
```

- Controleer of de privésleutel alleen staat op de servers uit de inventarisatie.
- Controleer of de vervaldatum in een bewakingsoverzicht staat met voldoende tijd om te vernieuwen.

---
id: sigcheck-handtekeningen-programmas-drivers
title: Digitale handtekeningen van programma's en drivers controleren met Sigcheck
category: security
subcategory: systeembeveiliging
description: Met Sysinternals Sigcheck spoor je ongetekende of verdacht getekende uitvoerbare bestanden en drivers op.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [Windows, Sysinternals, Sigcheck, PowerShell]
tags: [digitale handtekening, sigcheck, sysinternals, driver, uitvoerbaar bestand, authenticode, verificatie, malware]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers gebruiken vaak ongetekende programma's, of programma's die met een gestolen certificaat zijn ondertekend. Met Sigcheck uit de Sysinternals-suite zie je per bestand of er een geldige handtekening is, wie de uitgever is en of de verificatie slaagt. Zo vind je snel bestanden die niet kloppen met wat je verwacht.

## Sigcheck gebruiken

Download Sigcheck alleen van de officiële bron van Microsoft, en start het in een beheersessie op een systeem dat je mag onderzoeken. Scan een map met drivers of programma's:

```powershell
.\sigcheck64.exe -accepteula -e -s -u C:\Windows\System32\drivers
```

De opties betekenen het volgende:

| Optie | Betekenis |
| :--- | :--- |
| -accepteula | Accepteert de licentie zodat de tool direct draait |
| -e | Scant alleen uitvoerbare bestanden, ongeacht de extensie |
| -s | Doorzoekt ook submappen |
| -u | Toont alleen ongetekende bestanden (zonder VirusTotal-controle) |

Een bestand met een geldige handtekening van een gestolen certificaat dat nog niet is ingetrokken, valt met -u buiten de uitvoer. Laat je -u weg, dan zie je ook de getekende bestanden met hun uitgever. Voor een herhaalbare controle schrijf je de uitvoer met -c als CSV naar een bestand:

```powershell
.\sigcheck64.exe -accepteula -nobanner -e -s -c C:\Windows\System32\drivers > drivers.csv
```

Voor één bestand is PowerShell een snelle controle:

```powershell
Get-AuthenticodeSignature -FilePath 'C:\Tools\voorbeeld.exe' | Select-Object Path, Status, @{Name='Uitgever'; Expression={$_.SignerCertificate.Subject}}
```

Voorbeelduitvoer van Sigcheck:

```text
c:\tools\voorbeeld.exe:
        Verified:       Unsigned
```

## Uitvoer beoordelen

Een ongetekend bestand is niet automatisch kwaadaardig, want veel eigen tooling is niet getekend. Beoordeel het daarom in context: herkomst, locatie, en of de uitgever past bij de naam van het programma. Een driver die zich voordoet als van een bekende fabrikant maar geen geldige handtekening heeft, verdient extra aandacht.

## Veelgemaakte fouten

- Alleen op de aanwezigheid van een handtekening letten, niet op de uitgever.
- Een bestand in een systeemmap vertrouwen zonder de herkomst te controleren.
- De uitvoer van een mogelijk gecompromitteerd systeem als sluitend bewijs zien. Een rootkit kan resultaten verbergen.

## Controle achteraf

- Controleer of de CSV is aangemaakt en regels bevat voor de gescande map.
- Vergelijk de status van een bekend goed bestand met een tweede controle via Get-AuthenticodeSignature.
- Sigcheck verwijdert of blokkeert niets. Controleer of verdachte bestanden zijn overgedragen aan de persoon of het team dat ze verder onderzoekt.

---
id: wiper-malware-destructieve-aanvallen
title: Wiper-malware: destructieve aanvallen vermomd als ransomware
category: security
subcategory: dreigingen
description: Een wiper vernietigt gegevens zonder dat er een sleutel bestaat, en daarom verschilt het herstel sterk van ransomware.
kind: concept
platform: Windows
difficulty: gevorderd
tech: [Windows, Ransomware, Back-ups, VSS]
tags: [wiper, ransomware, destructieve malware, back-up, herstel, schaduwkopie, incidentrespons, vernieling]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wiper is malware die gegevens en systemen onherstelbaar vernietigt. Hij lijkt op ransomware, omdat bestanden onleesbaar worden, maar het doel is vernieling en niet afpersing. Voor incidentrespons is dat verschil belangrijk: er is geen sleutel om te kopen, dus herstel gaat alleen via schone back-ups en herinrichting.

## Kenmerken van een wiper

- Bestanden worden overschreven (bijvoorbeeld met nullen of willekeurige data) of versleuteld met een sleutel die niet wordt bewaard.
- Er is geen losgeldbrief, of de brief is een afleidingsmanoeuvre.
- De opstartsector, partities of het besturingssysteem worden beschadigd.
- Op veel systemen ontstaat tegelijk dezelfde schade, vaak doordat de malware via beheertools of groepsbeleid is verspreid.

| Kenmerk | Ransomware | Wiper |
| :--- | :--- | :--- |
| Doel | Afpersing | Vernieling |
| Herstel met sleutel | Soms mogelijk | Niet mogelijk |
| Losgeldbrief | Meestal aanwezig | Vaak afwezig |
| Herstelweg | Back-up of decryptor | Alleen back-up en herinrichting |

## Schaduwkopieën controleren

Aanvallers verwijderen vaak eerst herstelpunten en schaduwkopieën. Controleer in een opdrachtprompt of PowerShell met beheerrechten of die nog bestaan. Dit commando is alleen-lezen:

```powershell
vssadmin list shadows
```

Voorbeelduitvoer:

```text
Contents of shadow copy set ID: {4f2c1a7e-0000-0000-0000-000000000000}
   Contained 1 shadow copies at creation time: 1-12-2026 02:00:00
      Shadow Copy ID: {9b3d5e21-0000-0000-0000-000000000000}
         Original Volume: (C:)\\?\Volume{1a2b3c4d-0000-0000-0000-000000000000}\
         Shadow Copy Volume: \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy3
```

Zijn er geen schaduwkopieën, dan meldt vssadmin `No items found that satisfy the query.` Dat zegt alleen iets als je weet dat er eerder schaduwkopieën waren, want veel systemen maken ze nooit. Zijn ze onverwacht verdwenen, dan kan dat wijzen op een wiper of ransomware.

## Gevolgen voor herstel

Betalen helpt niet, omdat er geen sleutel is om terug te krijgen. Herstel begint met het isoleren van de getroffen systemen. Daarna richt je systemen opnieuw in vanuit een schone image en zet je gegevens terug uit offline of onveranderbare back-ups. Back-ups die via dezelfde beheeraccounts benaderbaar zijn, zijn in dit scenario vaak ook verloren.

## Veelgemaakte fouten

- Losgeld betalen in de hoop op een sleutel.
- Alleen schaduwkopieën als back-up gebruiken.
- Het aantal getroffen systemen onderschatten omdat de malware via beheertools is uitgerold.

## Controle achteraf

- Controleer of back-ups niet met gewone domeinbeheeraccounts gewist of aangepast kunnen worden.
- Voer een proefrestore uit van een kritiek bestand en noteer de hersteltijd.
- Vergelijk de uitvoer van vssadmin list shadows met de schaduwkopieën die je verwacht.

---
id: pua-potentieel-ongewenste-apps-blokkeren
title: Potentieel ongewenste apps (PUA) blokkeren met Microsoft Defender
category: security
subcategory: endpointbeveiliging
description: Schakel PUA-bescherming in om adware en bundelware te blokkeren, en controleer de instelling met PowerShell.
kind: procedure
platform: Windows
difficulty: beginner
tech: [Microsoft Defender, PowerShell]
tags: [pua, potentieel ongewenste app, adware, bundelware, microsoft defender, endpoint, puaprotection, beveiligingsinstelling]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Potentieel ongewenste apps (PUA) zijn programma's die geen klassieke malware zijn, maar wel ongewenst. Denk aan adware, browsertoolbars, cryptominers en bundelware die stiekem extra software installeert. Microsoft Defender kan deze apps blokkeren. Dit artikel laat zien hoe je de bescherming inschakelt en controleert.

## Wat zijn PUA's?

PUA's komen vaak binnen via gratis downloads, installers met vooraangevinkte opties en advertenties in zoekresultaten. Ze veranderen je startpagina, tonen advertenties of gebruiken rekenkracht van het systeem. Antivirusprogramma's classificeren ze apart van malware, daarom heb je een eigen instelling nodig.

## Status controleren

Open PowerShell als administrator en bekijk eerst of PUA-bescherming al aan staat. Dit geldt voor systemen waarop Microsoft Defender Antivirus de actieve virusscanner is.

```powershell
Get-MpPreference | Select-Object PUAProtection
```

Voorbeelduitvoer:

```text
PUAProtection
-------------
            0
```

De uitvoer is een getal: 0 betekent uit, 1 ingeschakeld en 2 auditmodus.

## PUA-bescherming inschakelen

```powershell
Set-MpPreference -PUAProtection Enabled
```

De mogelijke waarden zijn:

| Waarde | Betekenis |
| :--- | :--- |
| Disabled | PUA-bescherming staat uit |
| Enabled | PUA's worden geblokkeerd |
| AuditMode | PUA's worden alleen gelogd, niet geblokkeerd |

Gebruik AuditMode om eerst te zien wat er geblokkeerd zou worden. Zet de instelling na de proef op Enabled. Als de instelling via Intune of groepsbeleid wordt beheerd, kan het beleid een lokale wijziging negeren of later terugzetten. Pas dan het beleid zelf aan.

## Veelgemaakte fouten

- De instelling zetten zonder de status te controleren, terwijl beleid haar overschrijft.
- AuditMode laten staan nadat de proef is afgerond.
- Een PUA-melding gelijkstellen aan een besmetting, terwijl het vaak een ongewenst installatieprogramma betreft.

## Controle achteraf

- Controleer met Get-MpPreference of PUAProtection de waarde 1 heeft.
- Bekijk in de beveiligingsgeschiedenis van Microsoft Defender of PUA's zijn gemeld of geblokkeerd.
- Controleer na een beleidsupdate of de waarde nog steeds 1 is.

---
id: deepfakes-stemklonen-fraude-verificatie
title: Deepfakes en stemklonen bij fraude: herkennen en verificatieafspraken
category: security
subcategory: social engineering
description: Nagemaakte stemmen en video's worden bij betaalfraude ingezet, en een terugbelprocedure helpt het risico te verkleinen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Social engineering, Verificatie]
tags: [deepfake, stemklonen, betaalfraude, social engineering, terugbellen, verificatie, fraudepreventie, betalingen]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met deepfakes en stemklonen kunnen criminelen de stem of het gezicht van een bekend persoon nabootsen. Bij betaalfraude bellen ze een financieel medewerker met de stem van een directeur, of voeren ze een videogesprek dat echt lijkt. Dit artikel beschrijft hoe zo'n aanval verloopt en welke verificatieafspraken helpen.

## Hoe de aanval verloopt

1. De aanvaller verzamelt audio of video van de persoon, bijvoorbeeld uit webinars of openbare video's.
2. Hij maakt een korte nepstem of nepclip.
3. Hij belt of vergadert met het doelwit en vraagt om een spoedbetaling of een wijziging van bankgegevens.
4. Door tijdsdruk en geheimhouding slaat de medewerker de gebruikelijke controles over.

| Signaal | Wat je ziet |
| :--- | :--- |
| Druk | Spoed, geheimhouding, "niemand mag het weten" |
| Afwijkend verzoek | Een nieuw rekeningnummer of een betaling buiten de procedure |
| Technische tekenen | Onnatuurlijke pauzes, wisselend achtergrondgeluid of vreemde lipbewegingen |

Technische tekenen zijn niet betrouwbaar, omdat de kwaliteit van nepmateriaal snel verbetert. Vertrouw daarom op de procedure, niet op het gevoel dat iemand klinkt als de directeur.

## Verificatieafspraken

- Betalingen boven een afgesproken bedrag worden altijd teruggebeld op een nummer uit het interne telefoonboek, niet op het nummer dat de aanvrager opgaf.
- Wijzigingen van bankgegevens worden ongeacht het bedrag via een bekend nummer nagevraagd en door een tweede persoon goedgekeurd.
- Audio of video is nooit het enige bewijs van een opdracht. Bevestig het verzoek via een ander kanaal.
- Spreek eventueel mondeling een controlewoord af en deel dat nooit per e-mail of chatbericht.

## Veelgemaakte fouten

- Terugbellen op het nummer dat de aanvaller meegaf.
- Vertrouwen op de herkenbare stem als enige controle.
- Geen vastgelegde procedure voor wijzigingen van rekeningnummers.

## Controle achteraf

- Voer een gecontroleerde oefening uit waarbij een medewerker de terugbelprocedure moet doorlopen.
- Controleer of het betaalproces een tweede goedkeurder afdwingt voor nieuwe rekeningnummers.
- Controleer of de afgesproken bedragsgrens bekend is bij alle betrokken medewerkers.

---
id: afpersingsmails-sextortion-spam-afhandelen
title: Afpersingsmails en sextortion-spam herkennen en afhandelen
category: security
subcategory: social engineering
description: Bulkmails met oude wachtwoorden en dreigingen zijn meestal bluf, en gebruikers en mailfilters kunnen ze snel afhandelen.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [E-mail, Spamfilter]
tags: [sextortion, afpersing, spam, datalek, wachtwoord, mailfilter, phishing, e-mailbeveiliging]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij sextortion-spam wordt gedreigd met het publiceren van compromitterende beelden. Vaak staat er ook een oud wachtwoord of e-mailadres in de mail, afkomstig uit een ouder datalek. De afzender heeft meestal geen beelden en heeft het wachtwoord niet recent gestolen. Dit artikel laat zien hoe je deze mails herkent en hoe je gebruikers en mailfilters ermee laat omgaan.

## Kenmerken van deze mails

- De mail noemt een oud wachtwoord of e-mailadres uit een datalek.
- Er wordt gedreigd met publicatie van video's of met het sturen van de beelden naar contacten.
- De afzender eist een betaling in cryptovaluta binnen een korte deadline.
- De mails bevatten vaak geen bijlage, maar wel een link of een betaalinstructie.

## Richtlijnen voor gebruikers

Geef gebruikers een korte, vaste instructie:

1. Betaal niet en reageer niet op de mail.
2. Klik niet op links in de mail.
3. Meld de mail via de meldfunctie van de mailclient als spam of phishing.
4. Als het genoemde wachtwoord nog ergens wordt gebruikt, verander het direct en activeer MFA waar mogelijk.

## Mailfilters inrichten

Mailfilters vangen deze mails het best op met een combinatie van signalen:

| Signaal | Actie |
| :--- | :--- |
| Bericht faalt voor DMARC (SPF en DKIM leveren geen geldige, passende uitslag) | Score verhogen of in quarantaine plaatsen |
| Onderwerp bevat woorden als "wachtwoord" en "video" in combinatie met een betaaleis | Quarantaine voor beoordeling |
| Adres van een cryptowallet in combinatie met een dreigement | Quarantaine |
| Link naar een onbekende betaalpagina | Blokkeren |

Controleer regelmatig of legitieme mail niet onbedoeld in quarantaine terechtkomt.

## Veelgemaakte fouten

- Op de mail reageren, ook om te vragen of de dreiging echt is.
- Een datalek-wachtwoord blijven gebruiken, ook al is het bekend bij de afzender.
- Quarantaine instellen zonder het overzicht te controleren, waardoor legitieme mail verloren gaat.

## Controle achteraf

- Controleer de quarantaine van de afgelopen week op sextortion-mails en op valse positieven.
- Vraag een steekproef van gebruikers of zij de mail hebben gemeld.
- Controleer of gebruikers die het genoemde wachtwoord nog gebruikten het hebben gewijzigd en MFA hebben ingeschakeld. Vraag nooit naar het wachtwoord zelf.

---
id: ransomwarevariant-identificeren-no-more-ransom
title: Ransomwarevariant identificeren en decryptors zoeken via No More Ransom
category: security
subcategory: incidentrespons
description: Bepaal aan de hand van de losgeldbrief en de bestandsextensie welke variant actief is en of er een gratis decryptor bestaat.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [No More Ransom, PowerShell]
tags: [ransomware, losgeldbrief, bestandsextensie, decryptor, no more ransom, incidentrespons, variant, herstel]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: No More Ransom | https://www.nomoreransom.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je het herstel start, wil je weten met welke ransomwarevariant je te maken hebt. Sommige varianten zijn al gekraakt, waardoor er een gratis decryptor bestaat. Met de losgeldbrief en de bestandsextensie bepaal je de variant. Via het project No More Ransom (nomoreransom.org) controleer je of er een decryptor beschikbaar is.

## Stap 1: bewijs veiligstellen

Isoleer eerst de getroffen systemen van het netwerk. Maak daarna een kopie van één losgeldbrief en van een versleuteld bestand. Werk op de kopie, niet op het origineel. Bewaar ook het tijdstip van de eerste melding en de lijst van getroffen systemen.

## Stap 2: bestandsextensies in kaart brengen

Tel de bestandsextensies in een gedeelde map. Dit commando is alleen-lezen:

```powershell
Get-ChildItem -Path 'D:\Gedeeld' -Recurse -File | Group-Object Extension | Sort-Object Count -Descending | Select-Object Name, Count -First 10
```

Voorbeelduitvoer:

```text
Name     Count
----     -----
.ab3kq9   4821
.txt       120
```

Een extensie die bij de versleutelde bestanden hoort en niet bij normale bestanden, is de belangrijkste aanwijzing.

## Stap 3: de variant bepalen

Gebruik de tool Crypto Sheriff op de site van No More Ransom. Daar upload je versleutelde voorbeeldbestanden en de losgeldbrief, of vul je het e-mailadres, webadres of wallet-adres uit de brief in. Kies bestanden zonder gevoelige inhoud, want je deelt ze met een externe partij. Vergelijk het resultaat met de extensie die je vond. Bij twijfel vraag je een incidentresponsteam om de variant te bevestigen.

## Decryptors gebruiken

Gebruik alleen decryptors van No More Ransom of van een gerenommeerde beveiligingsleverancier. Download geen decryptor van een onbekende website, want die kan zelf malware bevatten. Test de decryptor eerst op een kopie van een paar bestanden voordat je hem op alles loslaat. Verwijder de malware eerst van het systeem, anders wordt er opnieuw versleuteld.

## Veelgemaakte fouten

- Een gratis decryptor van een onbekende site downloaden.
- De decryptor direct op de originele bestanden draaien.
- Betalen zonder eerst de variant en een decryptor te controleren.

## Controle achteraf

- Controleer of de geteste decryptor de kopie correct herstelt en of de bestanden te openen zijn.
- Controleer of de malware van de getroffen systemen is verwijderd voordat het herstel start.
- Controleer of het aantal herstelde bestanden overeenkomt met de lijst van getroffen bestanden.

---
id: device-code-phishing-flow-blokkeren
title: Device code phishing herkennen en de device code flow blokkeren
category: security
subcategory: identiteit en toegang
description: Aanvallers laten slachtoffers een code invoeren op de echte aanmeldpagina, en Conditional Access kan die flow beperken.
kind: procedure
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, Conditional Access]
tags: [device code phishing, device code flow, conditional access, tokens, aanmelding, mfa, identiteit, microsoft entra]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij device code phishing vraagt een aanvaller het slachtoffer om een code in te voeren op de echte aanmeldpagina van Microsoft. Het slachtoffer logt zelf in, inclusief MFA, en geeft zo de aanvaller toegang via tokens. Er is geen nepsite nodig. Dit artikel legt uit hoe deze aanval werkt en hoe je de device code flow met Conditional Access beperkt.

De device code flow is bedoeld voor apparaten zonder goede browser, zoals bepaalde opdrachtregeltools. Voor gewone gebruikers is hij zelden nodig.

## Verloop van de aanval

1. De aanvaller vraagt bij Microsoft een device code aan voor een app. De code is kort geldig, standaard 15 minuten.
2. Hij stuurt het slachtoffer een bericht met de code en een verzoek om die in te voeren.
3. Het slachtoffer voert de code in op de echte aanmeldpagina en logt in.
4. De aanvaller ontvangt tokens en heeft toegang zolang die geldig zijn.

## Aanmeldingen controleren

Bekijk in de aanmeldlogs van Microsoft Entra ID of er aanmeldingen met de device code flow zijn geweest. Dit zie je aan het veld Authentication protocol met de waarde Device code. Let op onverwachte locaties, apparaten die niet van de gebruiker zijn en aanmeldingen op tijden die niet passen bij de gebruiker.

## Device code flow blokkeren

Maak in Conditional Access (vereist Microsoft Entra ID P1 of hoger) een beleid. Kies de doelgroep bij Users en selecteer alle resources bij Target resources. Zet onder Conditions de voorwaarde Authentication flows aan, kies Device code flow en kies onder Grant de optie Block access. Sluit je noodaccounts uit. Zet het beleid eerst op Report-only, bekijk wie geraakt zou worden en schakel het daarna gefaseerd in:

| Groep | Actie |
| :--- | :--- |
| Pilotgroep | Blokkeren en testen |
| Gewone gebruikers | Blokkeren |
| Accounts of apparaten die de flow echt nodig hebben | Uitzondering, met een risicoanalyse en een einddatum |

De namen in de portal kunnen na updates wijzigen.

Is een account al misbruikt, trek dan de aanmeldsessies in (knop Revoke sessions bij de gebruiker) en reset het wachtwoord. Al uitgegeven toegangstokens kunnen nog korte tijd werken. Controleer ook of er na de aanval onbekende apparaten of MFA-methoden aan het account zijn toegevoegd, en verwijder die.

## Veelgemaakte fouten

- Het beleid meteen op alle gebruikers toepassen, waardoor een noodzakelijke app stopt.
- Een uitzondering zonder einddatum aanmaken.
- Denken dat een wachtwoordwijziging alle tokens direct ongeldig maakt.

## Controle achteraf

- Test met een testaccount in de pilotgroep of een aanmelding via de device code flow wordt geblokkeerd.
- Controleer in de aanmeldlogs of geblokkeerde pogingen zichtbaar zijn.
- Controleer of apps die de flow nodig hebben nog werken voor de uitzonderingsgroep.

---
id: lookalike-domeinen-monitoren-takedown
title: Lookalike-domeinen van je organisatie opsporen en laten verwijderen
category: security
subcategory: dreigingen
description: Typosquatting-domeinen vind je met een permutatietool, waarna je een takedown aanvraagt bij de registrar of hostingpartij.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [dnstwist, DNS]
tags: [typosquatting, lookalike domein, phishing, takedown, dnstwist, registrar, monitoring, dns]
wp: [B1-K3-W1, P2-K1-W1]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers registreren domeinen die bijna gelijk zijn aan dat van jouw organisatie, met een verwisselde letter, een andere extensie of een extra woord. Ze gebruiken die domeinen voor phishing en nepwebsites. Dit artikel laat zien hoe je zulke domeinen opspoort en hoe je een takedown aanvraagt.

## Domeinen zoeken

Met de open-sourcetool dnstwist genereer je varianten van je domein. Gebruik de optie voor geregistreerde domeinen om alleen de bestaande varianten te zien. Controleer de opties van jouw versie met de hulpfunctie:

```bash
dnstwist -h
dnstwist -r bedrijf.example
```

Voor extra woorden en andere extensies geef je met --dictionary en --tld een eigen woordenlijst of lijst met extensies mee.

Aanvullend kun je certificaattransparantielogs gebruiken. Nieuwe certificaten voor lookalike-domeinen verschijnen daarin vaak eerder dan een phishingmail.

## Gevonden domein controleren

Controleer of een gevonden domein echt wordt gebruikt. Bezoek een verdachte site niet vanaf je gewone werkplek, maar gebruik een afgeschermde analyseomgeving. Met PowerShell vraag je de DNS-records op:

```powershell
Resolve-DnsName -Name bedrijf-login.example -Type A
Resolve-DnsName -Name bedrijf-login.example -Type MX
```

Een foutmelding dat de naam niet bestaat, betekent dat de naam op dit moment niet in DNS staat. Het domein kan dan toch geregistreerd zijn; controleer dat via RDAP of WHOIS. Ontbreekt alleen het A-record, dan kan het domein nog steeds voor e-mail worden gebruikt. Bewaar een screenshot en de DNS-gegevens als bewijs.

## Takedown aanvragen

1. Zoek de registrar op via de RDAP- of WHOIS-gegevens van het domein.
2. Meld het domein bij het misbruikcontactadres van de registrar, met bewijs en het tijdstip.
3. Zoek de hostingprovider via het IP-adres en meld het misbruik ook daar.
4. Noteer de datum van de melding en volg de reactie op.

## Veelgemaakte fouten

- Alleen op exacte kopieën zoeken en de varianten met een extra woord of andere extensie missen.
- Een takedown aanvragen zonder bewijs, waardoor de partij de melding niet verwerkt.
- Vergeten het domein na de takedown opnieuw te controleren.

## Controle achteraf

- Controleer met Resolve-DnsName of het domein na de takedown geen A- of MX-records meer geeft.
- Controleer bij de volgende scan of het domein niet opnieuw actief is.
- Controleer of het mailfilter lookalike-domeinen als verdacht markeert.

---
id: sim-swapping-sms-tweede-factor-risico
title: SIM-swapping en waarom sms een zwakke tweede factor is
category: security
subcategory: identiteit en toegang
description: Bij SIM-swapping neemt een crimineel je telefoonnummer over, waardoor sms-codes naar de verkeerde persoon gaan.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Mobiele telefonie, MFA]
tags: [sim-swapping, sms, tweede factor, mfa, passkey, telefoonnummer, identiteit, beveiligingssleutel]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij SIM-swapping neemt een crimineel het telefoonnummer van een slachtoffer over door de mobiele provider te misleiden. Vanaf dat moment komen sms-codes die voor het slachtoffer bedoeld zijn bij de aanvaller terecht. Dit artikel legt uit hoe de aanval werkt en waarom sms als tweede factor zwak is.

## Hoe de aanval verloopt

1. De aanvaller verzamelt persoonsgegevens, bijvoorbeeld via datalekken of social engineering.
2. Hij belt de provider en doet zich voor als klant, of vraagt in een winkel met valse gegevens een vervangende SIM aan.
3. Het nummer wordt overgezet naar een SIM-kaart van de aanvaller.
4. De aanvaller vraagt wachtwoordherstel aan bij e-mail en banken, en ontvangt de sms-codes.

Het slachtoffer merkt vaak pas iets als het telefoonnummer plotseling geen bereik meer heeft.

## Waarom sms zwak is

Sms-codes worden via het mobiele netwerk verstuurd. Wie het nummer kan overnemen, ontvangt die codes dus ook. Sms is daarom minder betrouwbaar dan methoden die aan een apparaat of een fysieke sleutel gebonden zijn.

| Methode | Gevoelig voor SIM-swapping | Bestand tegen phishing |
| :--- | :--- | :--- |
| Sms-code | Ja | Nee |
| Authenticator-app met nummerbevestiging | Nee | Beperkt |
| Passkey | Nee | Ja |
| Fysieke beveiligingssleutel (FIDO2) | Nee | Ja |

## Maatregelen

- Stel voor belangrijke accounts een sterkere tweede factor in en verwijder sms waar het kan, ook als herstelmethode.
- Vraag je mobiele provider of je een extra beveiligingscode voor SIM- en abonnementswijzigingen kunt instellen.
- Meld direct bij de provider en bij de banken als je telefoon plotseling geen bereik meer heeft.

## Veelgemaakte fouten

- Sms als enige tweede factor laten staan voor e-mail en banken.
- Een sterkere methode toevoegen maar sms als herstelmethode ingeschakeld laten.
- Herstelcodes bewaren in een mailbox die de aanvaller via sms-herstel kan overnemen.

## Controle achteraf

- Controleer voor belangrijke accounts welke tweede factoren zijn ingesteld en of sms nog actief is.
- Test bij een pilotgroep of inloggen werkt met de sterkere methode, zonder het telefoonnummer te gebruiken.
- Vraag bij de provider na of de extra beveiligingscode voor SIM-wijzigingen actief is, als de provider die aanbiedt.
