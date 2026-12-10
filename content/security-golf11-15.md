---
id: defender-for-cloud-cspm-aanbevelingen
title: Cloud security posture management met Microsoft Defender for Cloud
category: security
subcategory: cloudbeveiliging
description: Leer hoe je de aanbevelingen en beveiligingsscore in Defender for Cloud leest en welke bevinding je als eerste oppakt.
kind: concept
platform: Microsoft Azure
difficulty: gemiddeld
tech: [Microsoft Defender for Cloud, Azure CLI]
tags: [cspm, defender for cloud, beveiligingsscore, aanbevelingen, cloudconfiguratie]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cloudomgevingen veranderen snel: nieuwe virtuele machines, opslagaccounts en netwerkregels ontstaan vaak buiten het zicht van het beveiligingsteam. Cloud Security Posture Management (CSPM) controleert de configuratie van die resources continu tegen beveiligingsnormen. Microsoft Defender for Cloud toont de bevindingen als aanbevelingen met een beveiligingsscore. Dit artikel laat zien hoe je die informatie leest en welke bevinding je eerst oppakt.

## Aanbevelingen en beveiligingsscore lezen

Elke aanbeveling beschrijft één configuratieprobleem op één of meer resources, zoals een opslagaccount zonder beperking van netwerktoegang. De beveiligingsscore vat samen in hoeverre je aan de aanbevelingen voldoet, uitgedrukt als percentage. Een hoge score betekent niet dat alles veilig is; de score helpt bij het bepalen van prioriteiten.

| Onderdeel | Wat je ziet | Hoe je prioriteert |
| :--- | :--- | :--- |
| Ernst | Hoog, middel of laag | Begin met hoog op productieresources |
| Getroffen resources | Aantal resources per bevinding | Eerst resources die direct bereikbaar zijn vanaf internet |
| Score-impact | Punten die je wint bij oplossing | Kies veel impact bij weinig inspanning |

Met de Azure CLI haal je de bevindingen op zonder de portal te openen:

```bash
az login
az account set --subscription <abonnement-id>
az security assessment list --query "[?status.code=='Unhealthy'].{Aanbeveling:displayName, Resource:id}" --output table
az security assessment-metadata list --query "[?severity=='High'].displayName" --output table
az security secure-scores list --output table
```

Het eerste overzicht bevat geen ernst. Die staat in de metadata: vergelijk de namen uit de eerste twee lijsten.

## Werkwijze per bevinding

1. Lees de beschrijving en de lijst met getroffen resources.
2. Controleer welke toepassing de resource gebruikt en wie de eigenaar is.
3. Pas de configuratie aan of leg een uitzondering vast met een einddatum.
4. Wacht op de volgende scan en controleer of de bevinding verdwenen is.

## Voorbeeld

Je ziet twee openstaande bevindingen: een opslagaccount zonder netwerkbeperking (ernst hoog) en een virtuele machine met een ontbrekende instelling (ernst middel). Het opslagaccount pak je als eerste aan, omdat het mogelijk vanaf internet bereikbaar is.

## Veelvoorkomende fouten

- **Alleen op de score sturen**: ook bij een hoge score kan er nog een kritieke bevinding openstaan.
- **Aanbevelingen zonder eigenaar**: zonder aanspreekpunt blijven bevindingen maandenlang open staan.
- **Uitzonderingen zonder einddatum**: tijdelijke afwijkingen worden permanent en verdwijnen uit het zicht.
- **Maar één abonnement bekijken**: omgevingen met meerdere abonnementen hebben vaak verschillende configuraties.

## Controle achteraf

- Controleer of elke hoge bevinding op productieresources een eigenaar en ticketnummer heeft.
- Vergelijk de beveiligingsscore na een week met de uitgangsscore en noteer de oorzaak van het verschil.
- Controleer één gecorrigeerde resource na de volgende scan; de bevinding moet verdwenen zijn.
---
id: cloud-vm-beheerpoorten-jit-toegang
title: Beheerpoorten van cloud-VM's afschermen met just-in-time-toegang
category: security
subcategory: cloudbeveiliging
description: Houd RDP- en SSH-poorten van cloud-VM's gesloten en open ze alleen tijdelijk en per aanvraag met just-in-time-toegang.
kind: procedure
platform: Microsoft Azure
difficulty: gemiddeld
tech: [Microsoft Defender for Cloud, Azure NSG]
tags: [jit, just-in-time, rdp, ssh, beheerpoort, netwerkbeveiligingsgroep]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerpoorten zoals RDP (3389) en SSH (22) staan vaak permanent open voor beheerders. Elke open poort is een doelwit voor brute-force-aanvallen en misbruik van gelekte wachtwoorden. Just-in-time-toegang (JIT) in Microsoft Defender for Cloud houdt die poorten gesloten en opent ze alleen tijdelijk, per aanvraag, voor een beperkt bronadres en een beperkte tijd. De functie hoort bij Defender for Servers Plan 2 en werkt alleen als de VM achter een netwerkbeveiligingsgroep of Azure Firewall staat.

## Werking en instellingen

Bij de inrichting bepaal je welke poorten onder JIT vallen, welke bronadressen zijn toegestaan en de maximale duur. Bij het inschakelen zet Defender weigerregels voor die poorten in de netwerkbeveiligingsgroep. Bestaande regels met een hogere prioriteit blijven voorgaan; controleer die dus zelf. Een aanvraag binnen het beleid wordt automatisch toegekend aan wie de juiste Azure-rechten heeft; er is geen aparte goedkeurder. Defender staat het verkeer dan tijdelijk toe en herstelt na afloop de oude regels. Een al opgebouwde verbinding wordt daarbij niet verbroken.

| Instelling | Aanbevolen waarde | Reden |
| :--- | :--- | :--- |
| Poorten | 22 en 3389 | Beheerpoorten die niet permanent open horen |
| Bronadres | Alleen het kantoor- of VPN-adres | Voorkomt toegang vanaf willekeurige internetadressen |
| Maximale duur | Enkele uren | Toegang vervalt vanzelf |
| Aanvraagrechten | Alleen beheerders die de VM beheren | Niet iedereen kan de poort openen |

## Controle van de blootstelling

Controleer vanaf een extern netwerk, bijvoorbeeld via een mobiele hotspot, of de poort gesloten is. Zorg dat de VM aanstaat, anders mislukt de test altijd. Gebruik PowerShell op een Windows-werkstation:

```powershell
Test-NetConnection -ComputerName <publiek-ip-vm> -Port 3389
```

Zonder actieve aanvraag moet het resultaat `TcpTestSucceeded : False` zijn. Na een aanvraag voor het eigen adres moet de poort wel bereikbaar zijn. Herhaal de test ook voor poort 22 bij Linux-VM's.

## Voorbeeld

Na een aanvraag van twee uur voor het kantoor-IP verschijnt er in de netwerkbeveiligingsgroep een tijdelijke toestaanregel. Na het verlopen van de periode geldt weer de weigering. Controleer dit in de activiteitenlog van de resource en in de regels van de netwerkbeveiligingsgroep.

## Veelvoorkomende fouten

- **Poort toch permanent openzetten "voor de zekerheid"**: daarmee omzeil je JIT volledig.
- **Bronadres op alle internetadressen zetten**: de tijdelijke toegang is dan alsnog openbaar.
- **Aanvraagrechten te ruim uitdelen**: de functie verliest dan zijn waarde.
- **Bestaande toestaanregels laten staan**: een regel met hogere prioriteit die dezelfde poort opent, maakt JIT zinloos.

## Controle achteraf

- Test vanaf buiten het netwerk dat de poorten 3389 en 22 gesloten zijn buiten een aangevraagde periode.
- Controleer dat de poort na de ingestelde duur weer geweigerd wordt.
- Controleer dat er geen andere regel in de netwerkbeveiligingsgroep dezelfde poorten openzet.
---
id: cloud-langlevende-toegangssleutels-vervangen
title: Langlevende cloudtoegangssleutels vervangen door tijdelijke credentials
category: security
subcategory: cloudbeveiliging
description: Vervang statische access keys door rollen, managed identities en federatie zodat er geen langlevende geheimen meer rondslingeren.
kind: procedure
platform: AWS en Microsoft Azure
difficulty: gemiddeld
tech: [AWS IAM, AWS CLI]
tags: [access keys, tijdelijke credentials, managed identity, federatie, iam]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: AWS Documentatie | https://docs.aws.amazon.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische toegangssleutels zijn langlevende geheimen zonder automatische vervaldatum. Ze belanden vaak in scripts, pipelines of configuratiebestanden. Een gelekte sleutel geeft de aanvaller dezelfde rechten als de eigenaar, vaak maanden lang zonder dat iemand het merkt. Dit artikel beschrijft waarom je deze sleutels vervangt en welke tijdelijke alternatieven er zijn.

## Waarom statische sleutels riskant zijn

- Ze worden zelden geroteerd en hebben geen vervaldatum.
- Ze zijn vaak breder toegekend dan nodig is, aan een gebruiker of servicegebruiker.
- Ze blijven geldig nadat de eigenaar van het project is vertrokken.

## Vervangingsroutes

| Situatie | Vervanging | Voordeel |
| :--- | :--- | :--- |
| Applicatie in de cloud | Rol of managed identity | Geen geheim om te beheren |
| Beheerder die handmatig werkt | Federatie met de identiteitsprovider en tijdelijke rol | Automatische vervaldatum en MFA |
| Script op een eigen server | IAM Roles Anywhere (aanmelden met een certificaat) | Tijdelijke credentials zonder access key |
| CI/CD-pipeline | Federatie vanuit de pipeline-identiteit | Geen opgeslagen sleutel in de repository |

## Inventariseren en uitfaseren in AWS

Controleer welke sleutels bestaan en wanneer ze voor het laatst gebruikt zijn:

```bash
aws iam list-access-keys --user-name <gebruikersnaam>
aws iam get-access-key-last-used --access-key-id <toegangssleutel-id>
```

Zet een sleutel die niet meer nodig is eerst op inactief. Dat is omkeerbaar en laat een eventuele fout snel zien:

```bash
aws iam update-access-key --access-key-id <toegangssleutel-id> --status Inactive --user-name <gebruikersnaam>
```

Verwijder de sleutel pas in een aparte stap, nadat niemand er meer last van heeft gehad. Een verwijderde sleutel is niet terug te halen.

Verwijderen is definitief. Voer dit apart uit en controleer eerst het sleutel-ID:

```bash
aws iam delete-access-key --access-key-id <toegangssleutel-id> --user-name <gebruikersnaam>
```

## Een tijdelijke rolsessie gebruiken

Alleen `assume-role` aanroepen verandert niets aan je sessie: je moet de teruggegeven waarden ook instellen. In bash, na aanmelding via bijvoorbeeld `aws sso login`:

```bash
read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN < <(aws sts assume-role --role-arn <rol-arn> --role-session-name <sessienaam> --query "Credentials.[AccessKeyId,SecretAccessKey,SessionToken]" --output text)
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN
aws sts get-caller-identity
```

## Voorbeeld

Een maandelijks batchscript gebruikte een ruim twee jaar oude sleutel van een servicegebruiker. Het script kreeg een rol met beperkte rechten, werd getest en daarna ging de oude sleutel op inactief.

## Veelvoorkomende fouten

- **Inactief zetten zonder testen**: een vergeten taak stopt midden in de nacht.
- **Sleutels in code bewaren**: ook in een privérepository of een kopie van een script.
- **Rol met brede beheerrechten**: tijdelijke credentials zijn pas veilig met beperkte rechten.
- **Sleutelleeftijd niet bewaken**: zonder rapportage blijven oude sleutels onzichtbaar.

## Controle achteraf

- Controleer dat elke overgebleven sleutel een eigenaar en gebruiksdoel heeft.
- Controleer vóór het verwijderen met `get-access-key-last-used` dat de sleutel niet recent gebruikt is en dat geen taak mislukt.
- Controleer met `aws sts get-caller-identity` dat de nieuwe sessie de verwachte rol toont en niet een gebruikersaccount met vaste sleutel.
---
id: cloud-incidentrespons-verschillen-on-premises
title: Incidentrespons in de cloud: wat anders is dan on-premises
category: security
subcategory: incidentrespons
description: Ontdek waar het draaiboek voor incidentrespons in IaaS of SaaS moet afwijken van on-premises, met focus op bewijs, isolatie en logging.
kind: procedure
platform: Cloud (IaaS en SaaS)
difficulty: gemiddeld
tech: [SIEM, Cloud forensics]
tags: [incidentrespons, cloud forensics, snapshot, quarantaine, logging]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een incident in de cloud lijkt op een incident on-premises, maar gereedschap, bewijs en verantwoordelijkheden verschillen sterk. Een verdachte virtuele machine sluit je niet fysiek af, en een kopie van een schijf maak je met een snapshot in plaats van een fysieke image. Dit artikel laat zien waar het draaiboek moet afwijken.

## Verschillen per servicemodel

| Aspect | On-premises | IaaS | SaaS |
| :--- | :--- | :--- | :--- |
| Bewijs | Schijven, geheugen en netwerkopnames | Snapshots en activiteitenlogs van de cloud | Auditlogs van de leverancier, vaak beperkt |
| Isolatie | Netwerkpoort of VLAN loskoppelen | Quarantainesubnet of aangepaste netwerkregels | Sessies intrekken en accounts blokkeren |
| Logging | Lokaal of in eigen SIEM | Diagnostische instellingen moeten vooraf aanstaan | Afhankelijk van licentie en leverancier |
| Verantwoordelijkheid | Eigen organisatie | Gedeeld met de cloudaanbieder | Vooral bij de leverancier |

## Voorbereiding

- Zet diagnostische logging aan vóór het incident; achteraf is de data vaak niet meer beschikbaar.
- Leg vast welke abonnementen, rollen en beheerders bestaan.
- Houd een afgeschermd onderzoeksaccount klaar dat alleen voor forensisch onderzoek wordt gebruikt.

## Stappen bij een verdachte VM

1. Maak een snapshot van de schijven voordat je iets wijzigt. Een snapshot bevat geen geheugen; leg dat apart vast als je daarvoor gereedschap hebt.
2. Isoleer de VM met een beperkende netwerkbeveiligingsgroep (Azure) of security group (AWS). Bestaande verbindingen kunnen daarbij blijven bestaan, dus controleer dat.
3. Bewaar de activiteitenlog en de configuratie van de resource met tijdstempels in UTC.
4. Vervang sleutels en geheimen die op de VM stonden en beperk de rechten van de gekoppelde rol of managed identity.

## Veelvoorkomende fouten

- **De VM direct stoppen of verwijderen**: je verliest geheugeninhoud en tijdelijke bestanden.
- **Uitgaand verkeer blokkeren zonder vastleggen**: daarmee mis je het beeld van de communicatie met de aanvaller.
- **Aannemen dat de leverancier alles logt**: SaaS-logs hebben vaak een beperkte bewaartermijn.
- **Een gedeelde beheerrekening gebruiken**: de herkomst van acties is dan niet meer aantoonbaar.

## Controle achteraf

- Controleer dat er een snapshot bestaat met een tijdstempel van vóór de isolatie.
- Controleer in de flow logs dat de geïsoleerde VM geen verbinding meer maakt met het normale netwerk.
- Controleer dat de activiteitenlog gedurende de afgesproken bewaartermijn in het SIEM beschikbaar blijft.
---
id: nas-beveiligen-ransomware-internetblootstelling
title: NAS-apparaten beveiligen tegen ransomware en blootstelling aan internet
category: security
subcategory: systeembeveiliging
description: Beveilig een NAS in het mkb met updates, uitgeschakelde clouddiensten, snapshots en afgeschermd beheer tegen ransomware en internettoegang.
kind: procedure
platform: NAS (Synology en QNAP)
difficulty: gemiddeld
tech: [Synology DSM, QNAP QTS]
tags: [nas, ransomware, snapshot, blootstelling, back-up, beheerpoort]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een NAS is in het mkb vaak de plek waar bestanden, back-ups en foto's samenkomen. Ransomware op een werkstation versleutelt daarna ook de gekoppelde netwerkshares. Een NAS die rechtstreeks op internet staat, wordt bovendien door geautomatiseerde scanners ontdekt. Dit artikel beschrijft hoe je een NAS beschermt tegen beide risico's.

## Maatregelen

| Maatregel | Waarom |
| :--- | :--- |
| Besturingssoftware en firmware direct updaten | Verhelpt bekende kwetsbaarheden |
| Clouddiensten uitschakelen die je niet gebruikt | Voorkomt een onnodige relay-verbinding naar de fabrikant |
| UPnP op router en NAS uitschakelen | De NAS kan niet zelf poorten openzetten |
| Tweestapsverificatie voor beheerders | Een gelekt wachtwoord is niet genoeg |
| Geen doorschakeling van beheerpoorten op de router | Beheer blijft intern of via een VPN |
| Snapshots en een kopie op aparte opslag | Herstel is mogelijk na versleuteling |
| Standaard admin-account uitschakelen en een eigen beheeraccount gebruiken | Vermindert aanvallen op bekende accounts |
| Aparte shares per afdeling met beperkte rechten | Ransomware bereikt niet alle data tegelijk |

## Blootstelling controleren

Controleer vanaf een extern netwerk, zoals een mobiele hotspot, of de beheerpoorten bereikbaar zijn. Standaard gebruikt Synology DSM voor het beheer poort 5000 (HTTP) en 5001 (HTTPS), en QNAP QTS poort 8080 en 443. SMB gebruikt poort 445.

```powershell
5000, 5001, 8080, 443, 445 | ForEach-Object {
    Test-NetConnection -ComputerName <publiek-ip-nas> -Port $_ |
        Select-Object RemotePort, TcpTestSucceeded
}
```

Al deze poorten moeten vanaf internet onbereikbaar zijn. Een geslaagde verbinding wijst op een doorschakeling of op een andere dienst die op dat adres luistert. Sommige providers blokkeren 445 zelf, dus controleer ook de doorschakelingen op de router.

## Voorbeeld

Na het sluiten van de doorschakeling geeft de test:

```text
RemotePort TcpTestSucceeded
---------- ----------------
      5000            False
      5001            False
```

Herhaal de test na elke wijziging aan de router of firewall.

## Veelvoorkomende fouten

- **Doorschakeling van beheerpoorten**: daarmee wordt het beheerpaneel openbaar bereikbaar.
- **Snapshots als enige kopie**: een aanvaller met beheerrechten kan ze wissen, en bij uitval van de NAS ben je ze kwijt.
- **Updates uitstellen**: bekende lekken blijven open.
- **Geen testherstel**: een back-up die nooit is teruggezet, is niet bewezen.

## Controle achteraf

- Voer de poorttest uit vanaf buiten het netwerk en controleer dat alle beheerpoorten gesloten zijn.
- Herstel één map uit een snapshot naar een testlocatie en vergelijk de inhoud met het origineel.
- Controleer dat de kopie op aparte opslag niet via dezelfde netwerkshare bereikbaar is.
---
id: firmware-bios-updates-beveiligingspatch
title: Firmware- en BIOS-updates van werkplekken en servers als beveiligingspatch beheren
category: security
subcategory: systeembeveiliging
description: Neem firmware en BIOS of UEFI op in je patchbeleid met inventarisatie, test, gefaseerde uitrol en controle.
kind: procedure
platform: Windows en Linux
difficulty: gemiddeld
tech: [UEFI, fwupd]
tags: [firmware, bios, uefi, patchbeleid, bitlocker]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: fwupd | https://fwupd.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Firmware en BIOS of UEFI bepalen hoe een apparaat opstart en welke hardwarefuncties beschikbaar zijn. Kwetsbaarheden in deze laag blijven vaak buiten het patchbeleid, terwijl ze onder het besturingssysteem werken en door endpointbescherming niet altijd zichtbaar zijn. Dit artikel laat zien hoe je firmware opneemt in de gewone patchcyclus.

## Inventariseren

Stel eerst de huidige versie vast. Op Windows toon je de BIOS-versie en datum met PowerShell:

```powershell
Get-CimInstance -ClassName Win32_BIOS | Select-Object Manufacturer, SMBIOSBIOSVersion, ReleaseDate
```

Op Linux gebruik je fwupd, dat firmware van veel fabrikanten ondersteunt:

```bash
sudo fwupdmgr refresh
sudo fwupdmgr get-devices
sudo fwupdmgr get-updates
```

## Patchproces

| Stap | Actie | Let op |
| :--- | :--- | :--- |
| 1 | Inventariseer per model en versie | Gebruik een beheertool of een export |
| 2 | Lees de releasenotes van de fabrikant | Kijk welke lekken zijn opgelost en of het opstartgedrag verandert |
| 3 | Test op een referentieapparaat | Controleer schermen, docks, VPN en encryptie |
| 4 | Rol uit in groepen | Begin met een kleine pilot |
| 5 | Controleer de nieuwe versie | Vergelijk het resultaat met de inventaris |

Controleer vóór een BIOS-update of de BitLocker-herstelsleutels beschikbaar zijn. Een update kan de herstelmodus activeren. Onderbreek daarom de beveiliging tot na de eerstvolgende herstart (in een PowerShell als administrator):

```powershell
Suspend-BitLocker -MountPoint "C:" -RebootCount 1
```

## Veilig installeren

Zorg dat laptops op netstroom hangen en dat de update niet onderbroken wordt. Een onderbroken firmware-update kan een apparaat onbruikbaar maken. Plan updates van servers in onderhoudsvensters. Op Windows installeer je de update met het hulpprogramma van de fabrikant of via Windows Update; op Linux met fwupd:

```bash
sudo fwupdmgr update
```

## Veelvoorkomende fouten

- **Firmware buiten het patchbeleid houden**: oude lekken blijven actief, ook na alle OS-updates.
- **Zonder test uitrollen**: een nieuwe UEFI-versie kan een docking station of VPN-client breken.
- **Batterij leeg laten lopen tijdens de update**: een onderbreking kan het apparaat onbruikbaar maken.
- **Geen herstelsleutels bewaren**: na een BIOS-update vraagt BitLocker soms om de herstelsleutel.

## Controle achteraf

- Controleer met de inventarisatie dat alle apparaten in de pilot de verwachte versie tonen.
- Controleer op de referentieapparaten dat fwupd of Windows Update geen onverwachte herhaalde updates voorstelt.
- Controleer dat de BitLocker-herstelsleutels van de gewijzigde apparaten veilig zijn opgeslagen.
---
id: linux-privilege-escalatie-gtfobins-verdedigend
title: Privilege-escalatie op Linux begrijpen met GTFOBins (verdedigend)
category: security
subcategory: systeembeveiliging
description: Zie hoe gewone binaries via sudo of het SUID-bit tot rootrechten kunnen leiden en sluit die paden verdedigend af.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [sudo, SUID]
tags: [privilege escalation, gtfobins, sudo, suid, hardening, linux]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: GTFOBins | https://gtfobins.github.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Linux kan een gewoon programma, zoals een editor of archiefprogramma, soms worden misbruikt om van een beperkte gebruiker root te worden. Het project GTFOBins verzamelt zulke binaries en beschrijft hoe ze misbruikt kunnen worden. Dit artikel richt zich op verdedigend gebruik: welke binaries hebben rechten via sudo of het SUID-bit, en hoe sluit je die paden af.

## Twee routes om in de gaten te houden

- **Sudo-regels**: een gebruiker mag een binary als root uitvoeren, vaak met beperkte opdrachten. Sommige binaries kunnen daarmee alsnog een shell starten.
- **SUID-bit**: een programma draait met de rechten van de eigenaar, meestal root. Een programma dat onnodig SUID is, vormt een risico.

## Inventariseren

Controleer welke sudo-rechten een gebruiker heeft. Dat vraagt om beheerrechten:

```bash
sudo -l -U <gebruikersnaam>
```

Zoek alle SUID-binaries op het systeem:

```bash
sudo find / -perm -4000 -type f 2>/dev/null
```

Vergelijk de lijst met de verwachte lijst. Zoek de naam van elk onbekend programma op in GTFOBins om te zien of het gevaarlijk kan zijn.

## Dichtzetten

Verwijder het SUID-bit van een binary die het niet nodig heeft. Laat het staan op onderdelen van het systeem zoals `sudo`, `su`, `passwd` en `mount`, anders werken die niet meer voor gewone gebruikers. Een pakketupdate kan het bit terugzetten.

```bash
sudo chmod u-s <pad-naar-binary>
```

Pas sudo-regels alleen aan met visudo, dat de syntaxis controleert voordat de wijziging wordt opgeslagen:

```bash
sudo visudo
```

Geef alleen de specifieke opdrachten toe die nodig zijn, niet een compleet programma dat een shell kan starten.

## Voorbeeld

Een gebruiker mag via sudo een editor als root starten. Via de editor is vaak een shell te openen, en daarmee heeft de gebruiker volledige rootrechten. De oplossing is de regel verwijderen. Moet de gebruiker een bepaald bestand bewerken, sta dan `sudoedit <pad-naar-bestand>` toe: de editor draait dan met de rechten van de gebruiker zelf.

## Veelvoorkomende fouten

- **Breed sudo-recht met NOPASSWD voor alles**: dan wordt elk programma een mogelijke route.
- **SUID-bit op een programma zonder reden laten staan**: dit blijft vaak jaren onopgemerkt.
- **Sudo-regels bewerken zonder visudo**: een fout kan de sudo-toegang van alle beheerders blokkeren.
- **Alleen het SUID-bit controleren**: sudo-regels vormen net zo goed een route.

## Controle achteraf

- Controleer met hetzelfde find-commando dat het verwijderde SUID-bit niet meer in de lijst staat.
- Controleer als de betreffende gebruiker met `sudo -l` dat alleen de toegestane opdrachten zichtbaar zijn.
- Controleer met `sudo visudo -c` dat de sudoers-configuratie na een wijziging geen fouten bevat.
---
id: ndr-network-detection-response-concept
title: Network Detection and Response (NDR): wat het ziet dat EDR mist
category: security
subcategory: logging en detectie
description: Begrijp hoe netwerkdetectie werkt, waar je de sensor plaatst en welke aanvullende waarde het biedt naast endpointbeveiliging.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [NDR, SPAN]
tags: [ndr, edr, netwerkdetectie, lateral movement, sensor, siem]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Endpoint Detection and Response (EDR) ziet wat er op een werkstation of server gebeurt. Network Detection and Response (NDR) kijkt naar het verkeer tussen apparaten en ziet daardoor activiteit die op geen enkel endpoint zichtbaar is: scans, laterale beweging, uitgaande verbindingen naar command-and-control en gegevensoverdracht via apparaten zonder agent. Dit artikel legt uit hoe NDR werkt en waar je het plaatst.

## Werking

NDR-sensoren ontvangen een kopie van het verkeer en analyseren protocollen, sessies en metadata. Ze bouwen een basislijn van normaal gedrag per apparaat en melden afwijkingen. Denk aan een printer die ineens SMB-verbindingen naar tientallen clients opent.

| Aspect | EDR | NDR |
| :--- | :--- | :--- |
| Bron | Proces- en bestandsactiviteit op het apparaat | Netwerkverkeer en metadata |
| Dekking | Alleen apparaten met een agent | Ook IoT, printers en apparaten zonder agent |
| Zichtbaar | Malware die lokaal draait | Verbindingen tussen systemen en naar buiten |
| Beperking | Een agent kan door een aanvaller worden uitgeschakeld | Ziet alleen verkeer dat langs de sensor komt |

## Plaatsing

De sensor krijgt het verkeer via een SPAN-poort op een switch of via een netwerk-TAP. Plaats de sensor minimaal op:

- de overgang van kantoor naar datacenter;
- het segment met servers en beheersystemen;
- de uitgang naar internet, met een duidelijk besluit of je vóór of achter de firewall meet.

Let op: verkeer tussen twee apparaten op dezelfde switch komt niet langs een TAP op de uplink. Je ziet het alleen als de betreffende poorten of VLAN's gespiegeld worden. Een overbelaste SPAN-poort kan bovendien pakketten laten vallen.

## Waarde naast EDR

NDR vult EDR aan. Een aanvaller die een endpoint vermijdt, bijvoorbeeld door een apparaat zonder agent te gebruiken, blijft zichtbaar in de verbindingen. Koppel NDR-meldingen in je SIEM aan het bijbehorende endpoint en account om onderzoek te versnellen.

## Voorbeeld

Een NDR-sensor meldt ongebruikelijk veel verbindingen op poort 445 van apparaat 10.20.5.14 naar veertig hosts binnen tien minuten. Het apparaat heeft geen EDR-agent. De analist ziet nu een mogelijke laterale beweging die anders onopgemerkt was gebleven.

## Veelvoorkomende fouten

- **Sensor op het verkeerde segment**: verkeer dat niet wordt gespiegeld of niet langs de TAP loopt, ziet de sensor niet.
- **Veel meldingen zonder basislijn**: de eerste weken geven veel false positives; plan tijd voor afstemming.
- **Versleuteling negeren**: NDR ziet vaak alleen metadata, dus je werkt met patronen en niet met inhoud.
- **Geen eigenaar voor meldingen**: ongetriageerde NDR-meldingen blijven liggen.

## Controle achteraf

- Controleer met een testverbinding tussen twee servers op hetzelfde segment dat de sensor die verbinding ziet.
- Controleer of een bekende testscan vanaf een testapparaat binnen de afgesproken tijd als melding verschijnt.
- Controleer dat elk NDR-alert in het SIEM een koppeling naar het endpoint en het account bevat.
---
id: proxylogs-analyseren-verdacht-webverkeer
title: Proxylogs analyseren op verdacht webverkeer
category: security
subcategory: logging en detectie
description: Lees de velden van proxylogs en zoek met eenvoudige opdrachten naar zeldzame domeinen, ongebruikelijke user-agents en grote uploads.
kind: procedure
platform: Linux (Squid)
difficulty: gevorderd
tech: [Squid, awk]
tags: [proxylog, squid, webverkeer, user-agent, exfiltratie, analyse]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Squid-cache | http://www.squid-cache.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een proxy registreert welke webadressen gebruikers opvragen. Bij een verdacht apparaat is dat vaak het eerste spoor van command-and-control-verkeer, phishingpagina's of datalekken. Dit artikel laat zien welke velden je nodig hebt en hoe je met eenvoudige opdrachten zeldzame domeinen en opvallende verzoeken opspoort.

## Velden in een Squid-logregel

Squid schrijft in het standaardformaat per verzoek een regel met de volgende velden. Met awk kun je ze per positie benaderen:

| Veld | Positie | Betekenis |
| :--- | :--- | :--- |
| Tijdstempel | $1 | Unix-tijd met milliseconden |
| Duur | $2 | Verwerkingstijd in milliseconden |
| Clientadres | $3 | Bron-IP van het verzoek |
| Resultaat/statuscode | $4 | Bijvoorbeeld TCP_MISS/200 of TCP_DENIED/403 |
| Bytes | $5 | Bytes naar de client, niet naar de server |
| Methode | $6 | GET, POST of CONNECT |
| URL | $7 | Opgevraagd adres; bij HTTPS vaak alleen host:poort |

De user-agent en de geüploade bytes zitten niet in het standaardformaat. Voeg ze achteraan toe in squid.conf, zodat de posities hierboven gelijk blijven. Vervang de bestaande `access_log`-regel:

```text
logformat uitgebreid %ts.%03tu %6tr %>a %Ss/%03>Hs %<st %rm %ru %>st "%{User-Agent}>h"
access_log daemon:/var/log/squid/access.log uitgebreid
```

Veld $8 is dan het aantal bytes dat Squid van de client ontving. Controleer met een testupload of dit ook voor HTTPS-tunnels klopt.

## Zoeken naar zeldzame domeinen

Domeinen die maar één of twee keer voorkomen, zijn vaak interessanter dan populaire. Het onderstaande commando haalt de host uit de URL, met of zonder schema, en telt de verzoeken:

```bash
sudo awk '{u=$7; sub(/^[a-zA-Z]+:\/\//, "", u); sub(/[:\/].*$/, "", u); print u}' /var/log/squid/access.log | sort | uniq -c | sort -n | head -20
```

## Zoeken naar ongebruikelijke uploads

Standaardlogs tonen alleen bytes naar de client, dus de omvang van uploads zie je daarin niet. Zonder uitgebreid formaat begin je met een lijst van POST-verzoeken. Zonder TLS-inspectie zie je zo alleen HTTP, want HTTPS verschijnt als CONNECT.

```bash
sudo awk '$6=="POST" {print $3, $7}' /var/log/squid/access.log | sort | uniq -c | sort -rn | head -20
```

Zoek in een logformaat met user-agent naar tools die niet in een browser horen te zitten:

```bash
sudo grep -Ei 'curl|python|powershell' /var/log/squid/access.log
```

## Voorbeeld

De domeinlijst toont één host met drie verzoeken, terwijl alle andere hosts honderden hebben. Die host verschijnt daarna in een POST-regel van een apparaat dat ook een onbekend proces draait. Dat is genoeg om het verder te onderzoeken, maar niet genoeg om het als incident te classificeren.

## Veelvoorkomende fouten

- **Alleen naar blokkades kijken**: een toegestane verbinding naar een onbekend domein is vaak de belangrijkste.
- **Logs te kort bewaren**: de bewaartermijn moet langer zijn dan de doorlooptijd van een onderzoek.
- **Tijdzones door elkaar halen**: vergelijk proxy- en endpointtijd in UTC.
- **Downloads verwarren met uploads**: gebruik de bytes-kolom niet als bewijs van uploads.

## Controle achteraf

- Controleer met een testverzoek naar een bekend domein dat de regel met de juiste tijd en het juiste clientadres in het log staat.
- Draai de domeintelling zonder `head` en controleer dat het testdomein met de juiste hostnaam verschijnt, ook voor CONNECT-regels.
- Controleer na een wijziging aan squid.conf met `sudo squid -k parse` op fouten en laad de configuratie daarna opnieuw met `sudo systemctl reload squid`.
---
id: ja3-ja4-tls-fingerprinting-malwareverkeer
title: Malwareverkeer herkennen met JA3- en JA4-TLS-fingerprints
category: security
subcategory: logging en detectie
description: Begrijp hoe TLS-clientfingerprints werken, waar je ze vindt en waar ze bij detectie tekortschieten.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [JA3, JA4]
tags: [ja3, ja4, tls, fingerprint, malwareverkeer, netwerkdetectie]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Wireshark-documentatie | https://www.wireshark.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

TLS versleutelt de inhoud van het verkeer, maar de eerste handshake van een client verraadt wel hoe die client is opgebouwd. JA3 en JA4 maken daar een korte fingerprint van op basis van versie, cipher suites, extensies en andere kenmerken van de ClientHello. Malware gebruikt vaak eigen TLS-bibliotheken, waardoor de fingerprint afwijkt van een gewone browser. Dit artikel legt uit hoe je die fingerprints vindt en waar ze tekortschieten.

## Werking

- **JA3** is een MD5-hash van vijf onderdelen uit de ClientHello: TLS-versie, cipher suites, extensies, elliptische curven en punt-formaten. De waarden binnen een veld staan gescheiden door streepjes, de velden door komma's.
- **JA4** is een nieuwere methode met een leesbaar eerste deel (onder meer protocol, TLS-versie en aantallen), gevolgd door twee ingekorte hashes. Cipher suites en extensies worden eerst gesorteerd, zodat een andere volgorde geen andere fingerprint geeft.

## Fingerprints vinden

Met tshark haal je beide fingerprints uit een opgeslagen capture. Het veld voor JA4 bestaat vanaf Wireshark 4.2; laat het bij een oudere versie weg:

```bash
tshark -r <capture.pcapng> -Y "tls.handshake.type == 1" -T fields -e ip.src -e tls.handshake.ja3 -e tls.handshake.ja4
```

Vergelijk de hash met een lijst van je eigen SIEM of met een lijst van de leverancier. Gebruik de hash nooit als enige bewijs.

## Beperkingen

| Beperking | Gevolg |
| :--- | :--- |
| Veel programma's gebruiken dezelfde TLS-bibliotheek | Een hash is niet uniek per programma |
| Moderne browsers randomiseren de volgorde van extensies | JA3 verandert per verbinding; JA4 vangt dit op |
| Malware kan de TLS-instellingen aanpassen | Een fingerprint is eenvoudig te omzeilen |
| Een inspectieproxy wijzigt de handshake | De fingerprint meet dan de proxy, niet de client |

## Voorbeeld

Een apparaat maakt verbinding met een onbekend domein en de JA3-hash komt overeen met een hash die een bekende remote-accesstool gebruikt. Dat is een aanwijzing, geen bewijs. Controleer eerst het proces op het apparaat en het domein voordat je escaleert.

## Veelvoorkomende fouten

- **Een hash blindelings blokkeren**: gewone applicaties kunnen dezelfde hash hebben en worden onbedoeld gestopt.
- **JA3 gebruiken voor moderne browsers**: de hash verandert door randomisatie; gebruik JA4 waar mogelijk.
- **Geen context bij de melding**: combineer altijd met domein, tijdstip en proces.
- **Lijsten nooit bijwerken**: oude fingerprints geven veel false positives en missen nieuwe clients.

## Controle achteraf

- Controleer met een bekende browser op een testapparaat dat tshark een fingerprint toont. Bij herhaling hoort JA4 bij hetzelfde soort verbinding gelijk te blijven; JA3 kan bij een browser veranderen.
- Controleer dat een melding op een fingerprint in het SIEM ook het proces en het domein toont.
- Controleer dat de lijst met fingerprints een eigenaar heeft en minstens elk kwartaal wordt bijgewerkt.
