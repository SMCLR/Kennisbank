---
id: poortscans-herkennen-firewall-ids-logs
title: Poortscans op je eigen netwerk herkennen in firewall- en IDS-logs
category: security
subcategory: logging en detectie
description: Hoe je horizontale en verticale poortscans in firewall- en Suricata-logs herkent en onderscheidt van je eigen geautoriseerde scanners.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Firewall, Suricata, UFW]
tags: [poortscan, firewall logs, ids, horizontale scan, verticale scan, suricata, detectie]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Suricata-documentatie | https://docs.suricata.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen of iemand je netwerk aftast, wat er is geraakt en of dat verwacht gedrag is.

## Patronen

| Patroon | Kenmerk in de log | Mogelijke betekenis |
|---|---|---|
| Verticaal | Een bron, een doel, veel poorten | Zoeken naar diensten op een host |
| Horizontaal | Een bron, veel doelen, dezelfde poort | Zoeken naar een kwetsbare dienst, bijvoorbeeld 445 of 3389 |
| Blok | Veel doelen en veel poorten | Brede inventarisatie |
| Traag | Enkele pogingen per uur, dagenlang | Drempelwaarden ontwijken |

## Tellen in UFW-logs

```bash
sudo grep 'UFW BLOCK' /var/log/ufw.log |
awk '{s=d=p=""; for(i=1;i<=NF;i++){split($i,a,"="); if(a[1]=="SRC")s=a[2]; if(a[1]=="DST")d=a[2]; if(a[1]=="DPT")p=a[2]} if(p!="") print s,d,p}' |
sort -u > combinaties.txt

# verticaal: aantal poorten per bron en doel
awk '{print $1,$2}' combinaties.txt | sort | uniq -c | sort -rn | head
# horizontaal: aantal doelen per bron en poort
awk '{print $1,$3}' combinaties.txt | sort | uniq -c | sort -rn | head
```

UFW begrenst het aantal logregels, dus zie de aantallen als ondergrens. Horizontale scans zie je vooral in logs van een centrale firewall die meerdere hosts bedient; pas de veldnamen daarop aan.

## Suricata-meldingen

Met de ET Open-regels beginnen scanmeldingen met `ET SCAN`:

```bash
jq -r 'select(.event_type=="alert" and (.alert.signature|startswith("ET SCAN"))) | [.src_ip, .alert.signature] | @tsv' /var/log/suricata/eve.json | sort | uniq -c | sort -rn | head
```

Niet elke scan geeft een melding; gebruik daarom ook de tellingen uit de firewall.

## Legitiem of verdacht

1. Houd een lijst bij van geautoriseerde scanners: bron-IP, eigenaar en scanvenster. Denk aan kwetsbaarheidsscanners en monitoring.
2. Klopt de bron maar niet het tijdstip of het doelbereik, vraag het dan na bij de eigenaar.
3. Scans vanaf internet zijn dagelijkse ruis. Let vooral op toegestane verbindingen daarna van hetzelfde bronadres.
4. Een onbekende interne bron die scant is ernstig: bepaal welke machine en welk account erachter zitten.

## Controle achteraf

- Elke opvallende bron is verklaard of als incident geregistreerd.
- De scannerlijst is actueel.
- Een eigen testscan met toestemming is in de logs terug te vinden.

---
id: geoblocking-nut-beperkingen
title: Geoblocking: nut en beperkingen als beveiligingsmaatregel
category: security
subcategory: netwerkbeveiliging
description: Wanneer het weigeren van landen ruis vermindert, hoe aanvallers eromheen gaan en hoe je het beperkt en meetbaar invoert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Firewall, nftables, Microsoft Entra ID]
tags: [geoblocking, landblokkade, vpn, residential proxy, conditional access, nftables, toegangsbeleid]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beslissen of een landblokkade voor een bepaalde dienst iets toevoegt, zonder er meer veiligheid van te verwachten dan hij biedt.

## Wat het wel en niet doet

| Situatie | Effect |
|---|---|
| Massale scans en wachtwoordgokken uit niet-toegestane landen | Minder verkeer en logruis |
| Aanvaller met VPN of cloudserver in een toegestaan land | Geen bescherming |
| Residential proxy of besmette thuisrouter in Nederland | Geen bescherming, oogt als gewone gebruiker |
| Gestolen sessietoken via een proxy in het juiste land | Geen bescherming |
| Medewerker op reis | Onterecht geblokkeerd |

Omzeilen kost weinig: een andere uitgang kiezen is voldoende. Zie geoblocking daarom als filter, niet als toegangscontrole. MFA, patching en monitoring blijven nodig.

## Op identiteitsniveau

In Microsoft Entra ID maak je onder Conditional Access bij Named locations een landenlocatie en gebruik je die als voorwaarde in een beleid. Zet het beleid eerst op report-only en sluit noodaccounts uit.

## Op de firewall

Voorbeeld met nftables dat alleen poort 443 beperkt. De reeksen zijn documentatieadressen en privéreeksen; vul de landreeksen van je GeoIP-leverancier in.

```text
table inet geo
delete table inet geo
table inet geo {
  set toegestaan_v4 {
    type ipv4_addr; flags interval
    elements = { 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 192.0.2.0/24 }
  }
  set toegestaan_v6 {
    type ipv6_addr; flags interval
    elements = { fc00::/7, 2001:db8::/32 }
  }
  chain input {
    type filter hook input priority -10; policy accept;
    iif "lo" accept
    meta l4proto { tcp, udp } th dport 443 ip saddr != @toegestaan_v4 counter drop
    meta l4proto { tcp, udp } th dport 443 ip6 saddr != @toegestaan_v6 counter drop
  }
}
```

De eerste twee regels zorgen dat opnieuw laden de oude tabel vervangt in plaats van regels te stapelen. Controleer de syntaxis met `sudo nft -c -f geo.nft` en laad daarna met `sudo nft -f geo.nft`. Vergeet IPv6 niet: een filter op alleen IPv4 laat de andere route open.

## Controle achteraf

- De tellers (`sudo nft list table inet geo`) lopen op bij verkeer van buiten de lijst.
- Een test vanaf een niet-toegestaan adres faalt, een toegestane gebruiker komt binnen.
- De landenlijst wordt automatisch ververst en er is een uitzonderingsprocedure met einddatum.

---
id: plaso-supertimeline-forensisch
title: Een supertimeline maken met Plaso (log2timeline)
category: security
subcategory: forensisch onderzoek
description: Met Plaso tijdstempels uit veel artefacten samenvoegen tot een tijdlijn en die filteren op het incidentvenster.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Plaso, Digitale forensiek]
tags: [plaso, log2timeline, psort, supertimeline, forensisch onderzoek, tijdlijn, dfir]
wp: [P2-K2-W2]
status: general
source: Plaso-documentatie | https://plaso.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebeurtenissen uit bestandssysteem, eventlogs, register en browserdata in een tijdlijn zetten, zodat je ziet wat er rond het incident gebeurde.

## Voorbereiding

- Werk op een geverifieerde kopie van het bewijs, nooit op het origineel.
- Reken op veel schijfruimte en uren verwerkingstijd bij een volledige schijf.
- Noteer de Plaso-versie. Afhankelijk van de installatie heten de programma's `log2timeline.py` of `log2timeline` (idem voor `psort` en `pinfo`).

## Stap 1: gebeurtenissen verzamelen

```bash
log2timeline.py --storage-file incident.plaso /bewijs/laptop07.E01
```

De bron kan een image, een map of een los bestand zijn. Bij meerdere partities of schaduwkopieën vraagt het programma wat je wilt verwerken. Met `log2timeline.py --info` zie je de beschikbare parsers; met `--parsers` beperk je de verwerking als je haast hebt.

## Stap 2: controleren wat erin zit

```bash
pinfo.py incident.plaso
```

Kijk naar het aantal events per parser en naar waarschuwingen. Een ontbrekende bron betekent niet dat er niets gebeurde.

## Stap 3: filteren op het venster

```bash
psort.py -o dynamic -w venster.csv incident.plaso \
  "date > '2026-03-02 08:00:00' AND date < '2026-03-02 12:00:00'"
```

Wil je alleen de minuten rond een bekend moment, gebruik dan een slice:

```bash
psort.py --slice "2026-03-02 09:05:00" --slice_size 15 -o dynamic -w rond-mail.csv incident.plaso
```

## Stap 4: analyseren

1. Open de CSV in een spreadsheet of in Timeline Explorer.
2. Begin bij een ankerpunt, zoals een alarm of een gedownload bestand.
3. Kijk wat er vlak ervoor en erna gebeurde: procesuitvoering, nieuwe bestanden, aanmeldingen.
4. Houd rekening met tijdzones: werk in UTC en reken meldingen van gebruikers om.
5. Bevestig elke belangrijke bevinding in het bronartefact. Tijdstempels kunnen bewust zijn aangepast (timestomping), en een veld kan iets anders betekenen dan je denkt (aanmaak, wijziging of uitvoering).

## Controle achteraf

- De hash van het image is voor en na de verwerking gelijk.
- Commando's, versie en filter staan in het onderzoeksverslag.
- De `.plaso`-file is bewaard, zodat je opnieuw kunt filteren zonder opnieuw te parsen.

---
id: forensische-schijfkopie-ftk-imager-verifieren
title: Een forensische schijfkopie maken en verifiëren met FTK Imager
category: security
subcategory: forensisch onderzoek
description: Stapsgewijs een schijfimage maken met write-blocking en de integriteit vastleggen met hashwaarden.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [FTK Imager, Digitale forensiek]
tags: [ftk imager, forensische kopie, write blocker, e01, hash, md5, sha1, bewijs]
wp: [P2-K2-W2]
status: general
source: Exterro (leverancier FTK Imager) | https://www.exterro.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bit-voor-bit kopie van een schijf maken die aantoonbaar gelijk is aan het origineel.

## Voorbereiding

- Toestemming en opdracht staan op schrift.
- Een onderzoeks-pc met FTK Imager en een lege doelschijf die groter is dan de bron.
- Een hardwarematige write-blocker tussen bronschijf en onderzoeks-pc.
- Een formulier voor de chain of custody: merk, model, serienummer, tijd en betrokkenen.

Draait het systeem nog, overweeg dan eerst een geheugendump (File > Capture Memory). Controleer ook op BitLocker: een image van een versleutelde schijf is zonder herstelsleutel niet leesbaar.

## Image maken

1. Sluit de bronschijf aan via de write-blocker en start FTK Imager als administrator.
2. Kies File > Create Disk Image.
3. Kies als brontype Physical Drive en selecteer de juiste schijf. Vergelijk grootte en model met je formulier.
4. Klik bij de bestemming op Add en kies het type, bijvoorbeeld E01 (met metadata en compressie) of Raw (dd).
5. Vul zaaknummer, bewijsnummer en onderzoeker in.
6. Kies doelmap, bestandsnaam en eventueel fragmentgrootte.
7. Vink Verify images after they are created aan en klik op Start.

## Hashwaarden vastleggen

Na afloop toont FTK Imager de MD5- en SHA1-hash van de bron en van de verificatie. Beide moeten overeenkomen. Bij de image wordt een tekstbestand met deze gegevens en eventuele leesfouten opgeslagen; bewaar dat bij het dossier.

Wil je daarnaast SHA-256 van de imagebestanden zelf vastleggen:

```powershell
Get-FileHash -Path E:\zaak42\laptop07.E* -Algorithm SHA256 |
  Export-Csv E:\zaak42\laptop07-sha256.csv -NoTypeInformation
```

Let op: de hash van een E01-bestand wijkt af van de hash van de schijfinhoud die FTK Imager berekent. Dat is normaal.

## Aandachtspunten

- Bij slechte sectoren kunnen hashes bij herhaald lezen verschillen. Noteer de fouten en lees niet onnodig opnieuw.
- Analyseer alleen een werkkopie; berg het origineel verzegeld op.

## Controle achteraf

- De verificatie meldt een match voor MD5 en SHA1.
- Later controleer je opnieuw via Verify Drive/Image (rechtsklik op het toegevoegde bewijsitem).
- Chain of custody en logbestand zijn compleet.

---
id: atomic-red-team-detecties-testen
title: Detecties testen met Atomic Red Team in een lab
category: security
subcategory: detectie
description: Aanvalstechnieken gecontroleerd nabootsen om te controleren of je SIEM en EDR alarm slaan.
kind: procedure
platform: Windows
difficulty: gevorderd
tech: [Atomic Red Team, PowerShell, SIEM, EDR]
tags: [atomic red team, detectie testen, mitre att&ck, invoke-atomictest, siem, edr, lab]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Atomic Red Team | https://atomicredteam.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aantonen dat een detectie echt werkt, in plaats van aannemen dat de regel wel zal afgaan.

## Voorwaarden

- Een geïsoleerde test-VM met snapshot, met dezelfde logging en agent als productie.
- Schriftelijke toestemming; meld de test aan wie de alarmen bewaakt.
- Nooit op een productiesysteem uitvoeren: de tests voeren echte technieken uit.

## Installeren

In een PowerShell-venster als administrator op de test-VM. Dit haalt een script van internet en voert het uit; lees het eerst door.

```powershell
IEX (IWR 'https://raw.githubusercontent.com/redcanaryco/invoke-atomicredteam/master/install-atomicredteam.ps1' -UseBasicParsing)
Install-AtomicRedTeam -getAtomics
```

Het downloaden van de testbestanden kan meldingen van antivirus geven. Maak alleen in het lab zo nodig een uitzondering voor `C:\AtomicRedTeam`.

## Een test uitvoeren

```powershell
Invoke-AtomicTest T1053.005 -ShowDetailsBrief
Invoke-AtomicTest T1053.005 -ShowDetails -TestNumbers 1
Invoke-AtomicTest T1053.005 -TestNumbers 1 -CheckPrereqs
Invoke-AtomicTest T1053.005 -TestNumbers 1
Invoke-AtomicTest T1053.005 -TestNumbers 1 -Cleanup
```

T1053.005 is het aanmaken van een geplande taak. Lees met `-ShowDetails` eerst wat de test doet. Ontbreekt een voorwaarde, dan installeert `-GetPrereqs` die.

## Resultaat beoordelen

| Vraag | Waar kijken |
|---|---|
| Is de gebeurtenis gelogd? | Event ID 4698 (vereist auditbeleid voor objecttoegang), Sysmon event ID 1 |
| Kwam het in de SIEM aan? | Zoek op hostnaam en tijdstip |
| Is er een alarm? | Alarmwachtrij van SIEM of EDR |
| Is het blokkeren gelukt? | EDR-tijdlijn en foutmelding in de console |

Noteer per techniek: gelogd, aangekomen, gealarmeerd. Zo zie je waar de keten breekt: auditbeleid, logforwarding of detectieregel.

## Verbeteren

Pas een onderdeel aan, herstel de snapshot of voer de cleanup uit, en draai dezelfde test opnieuw. Test ook een variant, zodat je regel niet alleen op de exacte opdrachtregel van Atomic reageert.

## Controle achteraf

- De cleanup is uitgevoerd of de snapshot teruggezet.
- Uitzonderingen in antivirus zijn verwijderd.
- De uitkomsten en verbeteracties zijn vastgelegd.

---
id: externe-ir-partij-retainer-inschakelen
title: Een externe incidentresponspartij inschakelen: retainer, afspraken en overdracht
category: security
subcategory: incidentrespons
description: Wat je vooraf met een leverancier van incidentrespons regelt en welke informatie je klaarzet voor een snelle start.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response]
tags: [retainer, incidentresponspartij, leverancier, escalatie, overdracht, cyberverzekering, voorbereiding]
wp: [P2-K2-W2, B1-K1-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een incident geen uren verliezen aan offertes, contracten en het zoeken naar basisinformatie.

## Retainer: wat leg je vast

| Onderwerp | Vraag |
|---|---|
| Bereikbaarheid | 24/7-nummer, ook in weekend en vakantie? |
| Reactietijd | Binnen hoeveel uur telefonisch, op afstand en op locatie? |
| Uren | Hoeveel zitten erin, wat kost meerwerk, vervallen ze? |
| Reikwijdte | Forensiek, herstel, onderhandeling, communicatie? |
| Gegevens | Verwerkersovereenkomst, opslaglocatie, geheimhouding, vernietiging? |
| Verzekering | Eist de cyberverzekeraar een bepaalde partij of een eerste melding bij hem? |

Controleer ook wie intern opdracht mag geven en tot welk bedrag, ook buiten kantooruren.

## Startpakket

Bewaar dit offline of buiten de eigen omgeving, want die kan versleuteld of afgeluisterd zijn.

```text
Contactpersonen en vervangers (telefoon, privékanaal)
Netwerktekening en lijst met kritieke systemen
Overzicht van internetkoppelingen en externe toegang
Logbronnen, bewaartermijnen en hoe je erbij komt
Back-upopzet en laatste geslaagde hersteltest
Beheerpartijen en hun contactgegevens
Procedure om tijdelijke accounts voor onderzoekers te maken
```

## Overdracht bij een incident

1. Bel het afgesproken nummer en gebruik een communicatiekanaal buiten de mogelijk besmette omgeving.
2. Geef een feitelijke samenvatting: wat is gezien, wanneer, welke systemen, wat al is gedaan.
3. Zet geen systemen uit en wis niets zonder overleg.
4. Spreek een incidentcoördinator, een vast overlegritme en een besluitenlogboek af.
5. Geef tijdelijke, persoonlijke accounts met MFA en trek ze na afloop in.

De verantwoordelijkheid blijft bij je organisatie, ook voor een eventuele melding van een datalek bij de Autoriteit Persoonsgegevens (in beginsel binnen 72 uur).

## Controle achteraf

- Het noodnummer is minstens jaarlijks getest.
- Het startpakket is actueel en offline bereikbaar.
- Na een inzet zijn tijdelijke accounts verwijderd, rapport en bewijs overgedragen en verbeterpunten toegewezen.

---
id: cybersecuritybeeld-nederland-lezen
title: Het Cybersecuritybeeld Nederland lezen en vertalen naar je eigen organisatie
category: security
subcategory: dreigingen
description: Hoe je het jaarlijkse dreigingsbeeld van NCTV en NCSC leest en gebruikt bij je eigen risicoafwegingen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Risicomanagement, Dreigingsinformatie]
tags: [cybersecuritybeeld, csbn, nctv, ncsc, dreigingsbeeld, risicoanalyse, digitale weerbaarheid]
wp: [B1-K1-W1, P2-K2-W1]
status: general
source: NCTV | https://www.nctv.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Van een landelijk rapport komen tot een korte lijst met vragen en acties voor je eigen organisatie.

## Wat het is

Het Cybersecuritybeeld Nederland (CSBN) is een jaarlijkse uitgave van de NCTV, opgesteld met onder meer het NCSC. Het beschrijft digitale dreigingen, de belangen die geraakt kunnen worden en de stand van de weerbaarheid. Het is een strategisch beeld: geen lijst met kwetsbaarheden en geen advies op maat. Voor actuele waarschuwingen gebruik je de beveiligingsadviezen van het NCSC.

## Zo lees je het

1. Pak de nieuwste editie en begin bij de samenvatting en de kernboodschappen.
2. Noteer wat nieuw of veranderd is ten opzichte van de vorige editie.
3. Maak onderscheid tussen actoren (staten, criminelen, anderen), hun doelen en de gebruikte methoden.
4. Let op passages over uitval en afhankelijkheden: niet elke verstoring komt door een aanval.
5. Lees de onderdelen over jouw sector en keten grondiger.

## Vertalen naar je organisatie

Stel per ontwikkeling dezelfde vragen:

| Vraag | Voorbeeld |
|---|---|
| Raakt het ons? | Zijn we leverancier van een vitale organisatie? |
| Via welke weg? | Externe beheertoegang, e-mail, een clouddienst |
| Wat hebben we al? | MFA, back-ups, monitoring, uitwijkplan |
| Wat ontbreekt? | Geen zicht op toegang van leveranciers |
| Wie beslist? | Eigenaar van het risico |

## Verwerken in de risicoafweging

- Werk het risicoregister bij: pas kans of impact alleen aan met een uitgeschreven reden.
- Beperk de uitkomst tot een klein aantal acties met eigenaar en datum.
- Leg ook vast wat je bewust niet doet en waarom.
- Vul het landelijke beeld aan met eigen incidenten en sectorinformatie.

Voor het management werkt een samenvatting van een pagina: drie relevante ontwikkelingen, wat ze voor de eigen processen betekenen en welk besluit je vraagt. Vermijd het overnemen van algemene dreigingstaal zonder vertaling naar systemen en diensten die men kent.

## Controle achteraf

- Elke actie verwijst naar een ontwikkeling uit het beeld en naar een eigen proces of systeem.
- De gebruikte editie staat in het risicoregister.
- Er is een datum gepland om bij de volgende editie opnieuw te kijken.

---
id: pyramid-of-pain-detectiewaarde
title: De Pyramid of Pain: waarom gedrag waardevoller is dan hashes
category: security
subcategory: detectie
description: Een model dat indicatoren rangschikt naar de moeite die het een aanvaller kost als je ze blokkeert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Detection engineering, Threat intelligence]
tags: [pyramid of pain, ttp, ioc, hashes, detectieregels, threat intelligence, david bianco]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: David J. Bianco, Enterprise Detection and Response | https://detect-respond.blogspot.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kiezen waar je detectie-inspanning het meest oplevert.

## Het model

David Bianco beschreef de piramide in 2013. Hoe hoger de laag, hoe lastiger het voor een aanvaller is om zich aan te passen.

| Laag (boven naar onder) | Voorbeeld | Moeite voor de aanvaller |
|---|---|---|
| TTP's | Wachtwoorden uit LSASS-geheugen halen | Zeer groot: werkwijze veranderen |
| Tools | Een bepaald hackprogramma | Groot: ander gereedschap zoeken of bouwen |
| Netwerk- en hostartefacten | Opvallende User-Agent, naam van een service | Hinderlijk |
| Domeinnamen | Domein van een C2-server | Beperkt: nieuw domein registreren |
| IP-adressen | Adres van een server | Klein |
| Hashwaarden | SHA-256 van een bestand | Triviaal: een byte wijzigen |

## Wat dit betekent in de praktijk

- Hashes en IP-adressen zijn niet waardeloos. Ze zijn precies, snel in te voeren en handig om tijdens een lopend incident andere besmette systemen te vinden. Ze verouderen alleen snel.
- Gedragsdetectie houdt langer stand, maar vraagt goede logging en meer afstemming om fout-positieven te beperken.
- Geef indicatoren een einddatum, zodat oude IP-adressen niet jarenlang meldingen geven.

## Voorbeeld

Een rapport noemt een kwaadaardig document dat PowerShell start.

1. Onderaan: blokkeer de hash van het document. Een nieuwe versie glipt erdoor.
2. Midden: alarmeer op het genoemde C2-domein.
3. Boven: alarmeer als een Office-programma een commandoshell of PowerShell start. Die regel werkt ook bij een ander document, domein en campagne.

## Zelf toepassen

1. Zet je bestaande detectieregels in een lijst en geef elk de laag.
2. Zie je vooral hashes en adressen, kies dan enkele relevante technieken uit MITRE ATT&CK.
3. Controleer of de benodigde gegevens binnenkomen, zoals procescreatie met opdrachtregel.
4. Schrijf de regel, test hem en meet het aantal meldingen.

## Controle achteraf

- Elke nieuwe regel heeft een laag, eigenaar en testbewijs.
- Er zijn regels op gedrag naast regels op indicatoren.
- Verlopen indicatoren worden periodiek opgeruimd.

---
id: diamond-model-intrusieanalyse
title: Het Diamond Model voor het analyseren van aanvallen
category: security
subcategory: detectie
description: Aanvallen beschrijven aan de hand van tegenstander, capaciteit, infrastructuur en slachtoffer en van daaruit verder zoeken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Threat intelligence, Incident response]
tags: [diamond model, intrusieanalyse, pivoting, tegenstander, infrastructuur, threat intelligence]
wp: [P2-K2-W2]
status: general
source: Caltagirone, Pendergast en Betz, The Diamond Model of Intrusion Analysis (2013), via DTIC | https://apps.dtic.mil/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Losse bevindingen ordenen, zien wat je nog niet weet en gericht verder zoeken.

## De vier hoekpunten

Elke gebeurtenis in een aanval beschrijf je als: een tegenstander zet een capaciteit in via infrastructuur tegen een slachtoffer.

| Hoekpunt | Vraag | Voorbeeld |
|---|---|---|
| Tegenstander | Wie zit erachter? | Vaak onbekend |
| Capaciteit | Welk middel of welke techniek? | Phishingdocument met macro |
| Infrastructuur | Waarlangs? | Afzenderdomein, C2-server |
| Slachtoffer | Wie of wat wordt geraakt? | Medewerker financiën, diens laptop |

Aanvullende kenmerken per gebeurtenis zijn onder meer tijdstip, fase, resultaat, richting, methode en benodigde middelen.

## Pivoteren

De lijnen tussen de hoekpunten zijn zoekrichtingen:

- Van slachtoffer naar capaciteit: welk bestand of proces vind je op de laptop?
- Van capaciteit naar infrastructuur: met welk domein maakt het verbinding?
- Van infrastructuur naar slachtoffer: welke andere systemen spraken met dat domein?
- Van infrastructuur naar tegenstander: wat zeggen registratiegegevens of eerdere rapporten?

## Reeks van gebeurtenissen

Zet de gebeurtenissen per slachtoffer in volgorde, bijvoorbeeld mail, uitvoering, verbinding naar buiten, laterale beweging. Zo zie je gaten: een verbinding zonder bekende uitvoering betekent dat je iets mist.

## Werkblad

```text
Gebeurtenis:           Tijd (UTC):
Tegenstander:          (onbekend of hypothese)
Capaciteit:
Infrastructuur:
Slachtoffer:
Bron van het bewijs:
Zekerheid:             bevestigd / waarschijnlijk / vermoeden
Volgende pivot:
```

## Valkuilen

- Te snel een dader aanwijzen. Gedeelde hosting en openbare tools maken toeschrijving onzeker, en voor herstel is die vaak niet nodig.
- Hypothesen en feiten door elkaar noteren.
- Alleen de techniek bekijken en niet waarom juist dit slachtoffer interessant was.

Het model vult MITRE ATT&CK aan: ATT&CK benoemt de technieken, het Diamond Model verbindt ze met infrastructuur, slachtoffers en actor.

## Controle achteraf

- Elk ingevuld hoekpunt verwijst naar bewijs.
- Lege hoekpunten zijn omgezet in onderzoeksvragen.
- Gevonden indicatoren zijn gecontroleerd in de hele omgeving.

---
id: linux-shellgeschiedenis-onderzoeken-incident
title: Shellgeschiedenis onderzoeken bij een Linux-incident
category: security
subcategory: forensisch onderzoek
description: Bash-history van gebruikers veiligstellen en lezen en herkennen wanneer die is gewist of gemanipuleerd.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, Bash, Digitale forensiek]
tags: [bash history, bash_history, histfile, histtimeformat, forensisch onderzoek, linux incident, anti-forensics]
wp: [P2-K2-W2]
status: general
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Reconstrueren wat er in shells is getypt, zonder de sporen te veranderen en zonder meer te concluderen dan het bestand toelaat.

## Veiligstellen

Standaard schrijft Bash de geschiedenis pas bij het afsluiten van de shell. Open sessies staan dus mogelijk nog alleen in het geheugen; maak zo nodig eerst een geheugendump en sluit niets af. Log niet in als de verdachte gebruiker. Schrijf naar een extern medium, hier `/mnt/bewijs`.

```bash
sudo find /home /root -maxdepth 2 -name '.*_history' -exec ls -la --time-style=full-iso {} +
sudo find /home /root -maxdepth 2 -name '.*_history' -print0 |
  sudo tar --null -czf /mnt/bewijs/historie.tar.gz -T -
sha256sum /mnt/bewijs/historie.tar.gz
```

Dit neemt ook zsh-, Python- en MySQL-geschiedenis in de homemap mee. Noteer de tijdstempels voordat je iets opent.

## Lezen

Was `HISTTIMEFORMAT` ingesteld, dan staat voor elk commando een regel als `#1772441100` (Unix-tijd). Omrekenen:

```bash
date -u -d @1772441100
```

Zoek in een uitgepakte kopie naar opvallende patronen:

```bash
grep -nE 'curl|wget|base64|chmod \+x|useradd|authorized_keys|HISTFILE|history -c' bash_history
```

Zonder tijdregels weet je alleen de volgorde binnen een weggeschreven blok. Meerdere sessies kunnen door elkaar staan.

## Tekenen van manipulatie

| Waarneming | Mogelijke oorzaak |
|---|---|
| Bestand is een symlink naar `/dev/null` | Geschiedenis bewust uitgeschakeld |
| Leeg of heel kort bij een actief account | `history -c` met `history -w`, of overschreven |
| `unset HISTFILE` of `HISTFILESIZE=0` | Opslaan voorkomen |
| Instellingen gewijzigd in `.bashrc` of `/etc/profile.d` | Blijvende onderdrukking |

Met `HISTCONTROL=ignorespace` verschijnt een commando dat met een spatie begint niet; sommige distributies zetten dit standaard aan. Een ontbrekend commando bewijst dus niets.

## Bevestigen met andere bronnen

```bash
sudo journalctl _COMM=sudo --since "2026-03-01"
last -F
```

Vergelijk ook `/var/log/auth.log` of `/var/log/secure`, auditd-logs (als er regels voor procesuitvoering waren) en wijzigingstijden van aangemaakte bestanden.

## Controle achteraf

- Archief en hash zijn vastgelegd in het dossier.
- Elke conclusie wordt door een tweede bron gesteund of als onzeker gemarkeerd.
- Gevonden wachtwoorden of tokens zijn afgeschermd en worden gerouleerd.
