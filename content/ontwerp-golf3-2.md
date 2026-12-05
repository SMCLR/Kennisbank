---
id: ontwerp-incidentcommunicatie-statuspagina-sjabloon
title: Incidentcommunicatie en statuspagina ontwerpen
category: ontwerp
subcategory: Servicebeheer en communicatie
description: Praktisch ontwerp en sjabloon voor gestructureerde incidentcommunicatie en statuspagina-updates tijdens IT-storingen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Statuspage, ITIL, Webhook, Markdown]
tags: [incidentcommunicatie, statuspagina, storing, major incident, communicatieplan, sjabloon, stakeholder, outage, statuspage, itil, communicatiematrix, melding]
wp: [B1-K3-W1, B1-K3-W2, P2-K2-W2]
related: [monitoring-alerting-ontwerp, disaster-recovery-plan-bcp-sjabloon, runbook-standaardprocedure-sop-sjabloon, high-availability-beschikbaarheid-sla-rekenen]
status: practice
errorcodes: []
source: ITIL 4 Incident Management Practice | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om tijdens een storing of gepland onderhoud helder, tijdig en consistent te communiceren met gebruikers, opdrachtgevers en interne teams. Een goed ingerichte statuspagina voorkomt overbelasting van de servicedesk door terugkerende telefoontjes en maakt voortgang inzichtelijk zonder gevoelige technische details prijs te geven.

## Communicatiematrix en statusfasen

Bepaal vooraf per prioriteitsniveau hoe vaak updates verschijnen, welke kanalen worden gebruikt en wie eindverantwoordelijk is voor publicatie. Scheid de rol van technisch oplosser altijd van de rol van communicatiecoördinator bij ernstige incidenten.

| Prioriteit | Impact | Eerste melding | Update-interval | Kanalen | Verantwoordelijke |
| :--- | :--- | :--- | :--- | :--- | :--- |
| P1 (Kritiek) | Bedrijfsbrede uitval | Binnen 15 minuten | Elke 30 minuten | Externe statuspagina, e-mail, Teams, SMS | Incident Manager |
| P2 (Hoog) | Kernproces verstoord | Binnen 30 minuten | Elk uur | Statuspagina, e-mail, Teams | Servicedesk Lead |
| P3 (Middel) | Deelfunctie beperkt | Binnen 2 uur | Elke 4 uur | Interne statuspagina, ticketportaal | Servicedesk |
| P4 (Laag) | Kleine verstoring | Binnen 1 werkdag | Bij oplossing | Ticketportaal | Behandelaar |

Werk met vier vaste statusfasen op de statuspagina: `Investigating` (onderzoek gestart), `Identified` (oorzaak gevonden), `Monitoring` (oplossing doorgevoerd, stabiliteit wordt bewaakt) en `Resolved` (volledig hersteld).

## Sjabloon voor statuspagina-updates

Leg vaste bouwstenen vast zodat een beheerder onder tijdsdruk binnen twee minuten een feitelijk bericht kan publiceren. Vermijd interne servernamen, IP-adressen en schuldvragen op een publieke pagina.

```text safe
[STATUS: Investigating | Identified | Monitoring | Resolved]
Titel: Vertraging bij inloggen op Klantportaal
Datum en tijd: 2026-12-02 09:15 CET
Getroffen diensten: Klantportaal (web), API-koppeling facturatie

Wat merkt u?
Gebruikers ontvangen een time-out melding bij het aanmelden op het portaal.
Bestaande sessies blijven vooralsnog actief.

Wat doen wij nu?
Ons beheerteam onderzoekt de oorzaak van de authenticatievertraging en schaalt
capaciteit bij om de dienstverlening te stabiliseren.

Tijdelijke oplossing (workaround):
Geen workaround beschikbaar. Lopende bestellingen worden na herstel verwerkt.

Volgende update:
Uiterlijk om 09:45 CET of eerder zodra er nieuwe informatie bekend is.
```

> [!VERIFIEER] De exacte API-velden, component-ID's en authenticatieheaders verschillen per statuspaginaplatform zoals Atlassian Statuspage, Cachet of Uptime Kuma. Controleer de actuele API-documentatie van het gekozen platform voor automatische koppelingen.

## Automatische publicatie via webhook

Koppel het incidentformulier of een beheerscript aan de API van een externe statuspagina (gehost buiten het eigen datacenter, zodat deze bereikbaar blijft als het eigen netwerk uitvalt).

```powershell change
$headers = @{
    "Authorization" = "OAuth $env:STATUSPAGE_API_KEY"
    "Content-Type"  = "application/json"
}
$body = @{
    incident = @{
        name           = "Vertraging bij inloggen op Klantportaal"
        status         = "investigating"
        impact_override = "major"
        body           = "Wij onderzoeken momenteel inlogproblemen. Volgende update om 09:45 CET."
        component_ids  = @("comp-portal-01")
    }
} | ConvertTo-Json -Depth 4

Invoke-RestMethod -Method Post `
    -Uri "https://api.statuspage.io/v1/pages/page-contoso-01/incidents" `
    -Headers $headers -Body $body
```

## Voorbeeld

Hieronder staat de terugkoppeling van het communicatiescript tijdens een P1-storing op de authenticatieserver `SRV-AUTH-01.contoso.local` (`10.20.10.5`), waarbij de publieke statuspagina alleen de dienstnaam toont.

```text output
[09:14:02] Intern incident aangemaakt: INC-2026-0418 (Bron: SRV-AUTH-01 / 10.20.10.5)
[09:15:10] Externe statuspagina bijgewerkt -> ID: inc_9f2a4c | Status: investigating
[09:15:12] Teams-kanaal #major-incidents geinformeerd (42 leden)
[09:40:05] Status gewijzigd -> ID: inc_9f2a4c | Status: identified
[10:05:19] Status gewijzigd -> ID: inc_9f2a4c | Status: resolved (Duur: 51 min)
```

## Veelvoorkomende fouten

- De statuspagina hosten op dezelfde server of hetzelfde domein als de productiedienst, waardoor de pagina bij een grote storing zelf ook onbereikbaar is.
- Geen vaste vervolgtijd vermelden, waardoor gebruikers blijven bellen omdat ze niet weten of er nog aan het probleem wordt gewerkt.
- Interne hostnamen, foutstacktraces of IP-adressen uit monitoring direct doorplaatsen naar een publieke statuspagina.
- Vergeten een `Resolved`-melding en korte terugblik te sturen nadat de techniek alweer draait.

## Controle achteraf

Test elk kwartaal of het statuspaginakanaal onafhankelijk bereikbaar is en verifieer de laatste gepubliceerde incidentstatus.

```powershell safe
Invoke-RestMethod -Method Get -Uri "https://status.contoso.local/api/v2/summary.json" |
    Select-Object -ExpandProperty status
```
---
id: ontwerp-archiveringsbeleid-koude-opslag-kosten
title: Archiveringsbeleid, koude opslag en kostenbeheersing
category: ontwerp
subcategory: Opslag en databeheer
description: Ontwerp een gestructureerd archiveringsbeleid met opslaglagen, retentieregels en kostenbeheersing voor koude opslag.
kind: reference
platform: Azure / AWS / On-premises
difficulty: gemiddeld
tech: [Azure Blob Storage, S3 Glacier, Lifecycle Management, PowerShell]
tags: [archivering, koude opslag, cold storage, archive tier, retentiebeleid, kostenbeheersing, lifecycle policy, storage tiering, compliance, bewaartermijn, cloudkosten, backup]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [backup-herstelprocedure, capaciteitsplanning, avg-gdpr-privacy-voor-it-beheer, ontwerp-audit-readiness-bewijsstukken-dossier]
status: general
errorcodes: []
source: Microsoft Learn Azure Blob Storage Access Tiers | https://learn.microsoft.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer je opslagkosten wilt verlagen zonder wettelijke bewaartermijnen of herstelmogelijkheden in gevaar te brengen. Een archiveringsbeleid verdeelt data automatisch over warme en koude opslaglagen op basis van leeftijd, toegangsbehoefte en compliance-eisen zoals fiscale bewaarplicht of AVG-verwijdertermijnen.

## Opslaglagen en kostenfactoren

Koude opslag is per gigabyte aanzienlijk goedkoper dan warme opslag, maar rekent hogere kosten voor leesacties, dataretrieval (rehydratie) en vroegtijdige verwijdering. Maak daarom een bewuste keuze per dataset.

| Opslaglaag | Geschikt voor | Opslagkosten per GB | Opvraagkosten | Minimale bewaarduur | Hersteltijd |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hot (Warm) | Actieve projectdata en dagelijks gebruik | Hoog | Zeer laag | Geen | Direct (ms) |
| Cool (Koel) | Maandrapportages en recente back-ups | Gemiddeld | Laag | 30 dagen | Direct (ms) |
| Cold (Koud) | Oude projectdossiers en kwartaaldata | Laag | Gemiddeld | 90 dagen | Direct (ms) |
| Archive (Archief) | Wettelijke archieven (5 tot 7 jaar) | Zeer laag | Hoog | 180 dagen | Uren (rehydratie) |

Let op het verschil tussen back-up en archivering: een back-up is bedoeld voor snel herstel na calamiteiten, terwijl een archief statische data langdurig en onveranderlijk (immutable) bewaart voor bewijslast of historie.

## Lifecycle-beleid automatiseren

Handmatig verplaatsen van bestanden is foutgevoelig. Definieer automatische lifecycle-regels die objecten na een vast aantal dagen zonder wijziging verplaatsen naar een goedkopere laag en na afloop van de wettelijke termijn veilig verwijderen.

```json change
{
  "rules": [
    {
      "enabled": true,
      "name": "Financieel-Archief-7Jaar",
      "type": "Lifecycle",
      "definition": {
        "filters": {
          "blobTypes": ["blockBlob"],
          "prefixMatch": ["financieel/facturen/"]
        },
        "actions": {
          "baseBlob": {
            "tierToCool": { "daysAfterModificationGreaterThan": 30 },
            "tierToCold": { "daysAfterModificationGreaterThan": 90 },
            "tierToArchive": { "daysAfterModificationGreaterThan": 365 },
            "delete": { "daysAfterModificationGreaterThan": 2555 }
          }
        }
      }
    }
  ]
}
```

> [!VERIFIEER] Exacte minimale bewaardagen, rehydratiekosten en namen van opslaglagen verschillen per cloudprovider (zoals Azure Blob Cool/Cold/Archive en AWS S3 IA/Glacier Instant/Deep Archive) en wijzigen regelmatig. Raadpleeg altijd de actuele prijscalculator voor definitieve begrotingen.

## Retentie- en kostenanalyse uitvoeren

Breng vooraf op een bestandsserver in kaart hoeveel opslagruimte ouder is dan een jaar en dus direct in aanmerking komt voor koude opslag.

```powershell safe
$pad = "\\SRV-FS-01.contoso.local\Projecten"
$grens = (Get-Date).AddDays(-365)
$bestanden = Get-ChildItem -Path $pad -File -Recurse -ErrorAction SilentlyContinue
$totaalGB = [math]::Round(($bestanden | Measure-Object Length -Sum).Sum / 1GB, 2)
$oudGB = [math]::Round(($bestanden | Where-Object LastWriteTime -lt $grens | Measure-Object Length -Sum).Sum / 1GB, 2)
[PSCustomObject]@{
    Pad               = $pad
    Totaal_GB         = $totaalGB
    OuderDan365D_GB   = $oudGB
    ArchiefPotentieel = "$([math]::Round(($oudGB / [math]::Max($totaalGB,1)) * 100, 1))%"
}
```

## Voorbeeld

Uitvoer van de leeftijdsanalyse op bestandsserver `SRV-FS-01.contoso.local` (`10.20.10.25`) als onderbouwing voor het archiveringsontwerp.

```text output
Pad                                 Totaal_GB OuderDan365D_GB ArchiefPotentieel
---                                 --------- --------------- -----------------
\\SRV-FS-01.contoso.local\Projecten   4820.45         3181.50 66.0%

Geschatte besparing (3181 GB van Hot naar Archive):
Huidig (Hot):      EUR 57,26 / maand
Na beleid (Arch):  EUR  6,36 / maand
Netto reductie:    EUR 50,90 / maand (88,9% lager, excl. rehydratie)
```

## Veelvoorkomende fouten

- Data naar de Archive-laag verplaatsen en binnen 180 dagen weer verwijderen of overschrijven, wat leidt tot boetekosten voor vroegtijdige verwijdering (early deletion fee).
- Kleine bestanden van enkele kilobytes los archiveren in plaats van ze te bundelen, waardoor transactie- en metadata-overhead duurder worden dan de opslag zelf.
- AVG-verwijdertermijnen vergeten, waardoor persoonsgegevens onterecht zeven jaar in een onveranderlijk archief blijven staan.
- Geen rekening houden met rehydratietijd (tot 15 uur) bij hersteloefeningen of audits op korte termijn.

## Controle achteraf

Controleer na activering van het lifecycle-beleid of de regels actief zijn en of oudere objecten daadwerkelijk naar de beoogde opslaglaag verschuiven.

```bash safe
az storage account management-policy show \
  --account-name stcontosoarchief01 \
  --resource-group rg-opslag-prod \
  --query "policy.rules[].{Naam:name,Actief:enabled}" -o table
```
---
id: ontwerp-multi-tenant-scheiding-klantomgevingen
title: Multi-tenant scheiding voor klantomgevingen ontwerpen
category: ontwerp
subcategory: Architectuur en segmentatie
description: Ontwerpprincipes en isolatielagen om klantomgevingen veilig, schaalbaar en beheersbaar te scheiden binnen een gedeelde infrastructuur.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [VLAN, VRF, Entra ID, Kubernetes, RBAC]
tags: [multi-tenant, isolatie, klantomgeving, msp, netwerksegmentatie, vrf, vlan, rbac, noisy neighbor, tenant isolation, dataseparatie, beveiliging]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core, technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer]
status: general
errorcodes: []
source: Microsoft Azure Architecture Center Multitenant Solutions | https://learn.microsoft.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit architectuurconcept wanneer je als MSP of interne IT-afdeling meerdere klanten of organisatieonderdelen (tenants) op gedeelde hardware, virtualisatie of cloudplatformen onderbrengt. Een goed multi-tenant ontwerp voorkomt dat een incident, configuratiefout of piekbelasting bij klant A toegang geeft tot of hinder veroorzaakt voor klant B.

## Isolatiemodellen vergeleken

Kies per laag (netwerk, identiteit, compute en opslag) het isolatiemodel dat past bij het risicoprofiel, de compliance-eisen en het budget van de klant.

| Model | Beschrijving | Sterke punten | Aandachtspunten | Typische inzet |
| :--- | :--- | :--- | :--- | :--- |
| Silo (Volledig gescheiden) | Eigen VM's, database en netwerk per klant | Maximale isolatie, geen noisy neighbor | Hoogste kosten en meer beheerwerk | Zorg, overheid, financiële sector |
| Bridge (Hybride) | Gedeelde applicatielaag, eigen database en VLAN | Goede balans tussen kosten en veiligheid | Complexere automatisering en routing | Zakelijke MSP-klanten en SaaS |
| Pool (Volledig gedeeld) | Gedeelde applicatie en database met `TenantID` | Laagste kosten, snelle schaalbaarheid | Strenge applicatie- en RBAC-controles vereist | Standaard webdiensten en MKB-portalen |

## Isolatie over vier verdedigingslagen

Vertrouw nooit op een enkele scheidingslaag (Defense in Depth). Combineer de volgende maatregelen in elk multi-tenant ontwerp:

- **Netwerklaag**: Scheid klantverkeer via eigen VLAN's, firewallzones en waar nodig VRF-routeringstabellen. Blokkeer standaard alle verkeer tussen klant-VLAN's (default deny).
- **Identiteitslaag**: Gebruik aparte domeinen, Entra ID-tenants of strikte RBAC-scopes. Beheerders krijgen alleen tijdelijke rechten op de specifieke klantomgeving (Just-In-Time).
- **Computelaag**: Pas CPU-, geheugen- en IOPS-limieten toe om het noisy-neighbor-effect te voorkomen wanneer een klant een piekbelasting draait.
- **Datalaag**: Versleutel opslagvolumes of databases met unieke sleutels per klant en scheid back-upkluizen zodat herstel nooit per ongeluk in de verkeerde tenant landt.

## Configuratievoorbeeld voor tenant-isolatie

In een containerplatform wordt tenant-scheiding afgedwongen door elke klant een eigen namespace, harde resourcelimieten en een strikte NetworkPolicy te geven.

```yaml change
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-other-tenants
  namespace: tenant-alpha
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              tenant: alpha
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              tenant: alpha
    - to:
        - namespaceSelector: {}
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
```

> [!VERIFIEER] Kubernetes NetworkPolicies worden alleen afgedwongen als de gebruikte CNI-plug-in (zoals Calico of Cilium) netwerkbeleid ondersteunt. Op hypervisors zoals Hyper-V, VMware vSphere of Proxmox richt je vergelijkbare isolatie in met aparte virtual switches, VLAN-tagging en resource pools.

## Voorbeeld

Verificatie van gescheiden klantnamespaces en geblokkeerd verkeer tussen `tenant-alpha` en `tenant-beta` op clusterhost `SRV-HYP-01.contoso.local` (`10.20.10.5`).

```text output
Host: SRV-HYP-01.contoso.local (10.20.10.5)
VLAN 110 -> tenant-alpha (10.20.110.0/24) | VRF: VRF-ALPHA | Quota: 4 vCPU / 8 GiB
VLAN 120 -> tenant-beta  (10.20.120.0/24) | VRF: VRF-BETA  | Quota: 4 vCPU / 8 GiB

Isolatietest vanaf tenant-alpha naar tenant-beta (10.20.120.10:443):
Resultaat: Connection timed out (geblokkeerd door firewallregel DENY-INTER-TENANT)
```

## Veelvoorkomende fouten

- Een gedeeld beheernetwerk of jump host zonder MFA en sessielogging gebruiken, waardoor een gecompromitteerd beheeraccount direct toegang biedt tot alle klanten.
- Vergeten om gedeelde diensten zoals DNS, syslog, monitoring of back-upproxies te isoleren, waardoor klantdata toch via logbestanden uitlekt.
- Geen resourcelimieten instellen op gedeelde storage of hypervisors, waardoor een foutieve query bij een klant alle andere omgevingen traag maakt.
- Klantnamen of gevoelige kenmerken opnemen in publieke DNS-records of gedeelde certificaten (SAN-velden).

## Controle achteraf

Controleer per tenant of de quota en netwerkbeleidsregels actief zijn en voer een negatieve verbindingstest uit tussen twee klantomgevingen.

```bash safe
kubectl get resourcequota,networkpolicy -n tenant-alpha
```
---
id: ontwerp-telefonie-teams-voip-integratie
title: Telefonie en VoIP integreren met Microsoft Teams
category: ontwerp
subcategory: Unified Communications
description: Ontwerp- en inrichtingsprocedure voor het koppelen van zakelijke telefonie en VoIP aan Microsoft Teams met QoS en belplannen.
kind: procedure
platform: Microsoft 365 / Teams
difficulty: gemiddeld
tech: [Microsoft Teams Phone, SIP, SBC, QoS, PowerShell]
tags: [voip, telefonie, microsoft teams, direct routing, operator connect, sbc, sip trunk, qos, dial plan, belplan, call queue, auto attendant]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [vlan-subnetplan-vlsm, requirements-verzamelen, migratieplan-opstellen, monitoring-alerting-ontwerp]
status: practice
errorcodes: []
source: Microsoft Learn Teams Phone System Planning | https://learn.microsoft.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je een traditionele telefooncentrale (PBX) wilt vervangen of koppelen aan Microsoft Teams zodat medewerkers via een vast zakelijk nummer kunnen bellen op laptop, mobiel en bureautoestel. Het ontwerp behandelt de keuze van de PSTN-koppeling, netwerk- en QoS-eisen en de inrichting van gebruikers en belgroepen.

## PSTN-koppelingsopties vergelijken

Om vanuit Teams met het reguliere telefoonnetwerk (PSTN) te bellen, kies je eerst een aansluitmodel dat past bij de bestaande telecomcontracten en aanwezige kennis.

| Koppelingsmodel | Telecomprovider | Eigen SBC nodig | Beheerlast | Beste toepassing |
| :--- | :--- | :--- | :--- | :--- |
| Calling Plan | Microsoft | Nee | Laag | Kleine organisaties zonder bestaand SIP-contract |
| Operator Connect | Gecertificeerde partner | Nee (beheerd door provider) | Laag tot gemiddeld | Middelgrote organisaties met snelle overstap |
| Direct Routing | Eigen SIP-trunkprovider | Ja (fysiek of cloud-SBC) | Hoog | Bestaande PBX-integratie, analoge toestellen, maatwerk |

## Netwerk-, poort- en QoS-ontwerp

Spraakverkeer is extreem gevoelig voor vertraging (latency), variatie (jitter) en pakketverlies. Ontwerp het netwerk daarom met de volgende uitgangspunten:

- **Dedicated Voice VLAN**: Plaats fysieke Teams-toestellen en de Session Border Controller (SBC) in een apart VLAN met eigen DHCP-opties.
- **Firewall en media**: Sta uitgaand UDP-verkeer toe op poorten `3478` tot en met `3481` richting Microsoft 365 en zorg voor directe internetuitbraak (local breakout) zonder SSL-inspectie op spraakverkeer.
- **Quality of Service (QoS)**: Markeer audioverkeer met DSCP-waarde `46` (Expedited Forwarding, poortbereik `50000-50019` UDP) via Groepsbeleid (GPO) of Intune en geef dit voorrang op switches en routers.

## Gebruiker en Direct Routing inrichten

Na het licentiëren van de gebruiker (Teams Phone Standard) en het registreren van de SBC koppel je het telefoonnummer en het routeringsbeleid via PowerShell.

```powershell change admin
Connect-MicrosoftTeams

# Controleer of de SBC is geregistreerd
Get-CsOnlinePSTNGateway -Identity "sbc-01.contoso.local"

# Wijs telefoonnummer en Direct Routing toe aan een gebruiker
Set-CsPhoneNumberAssignment -Identity "j.devries@contoso.local" `
    -PhoneNumber "+31205550142" `
    -PhoneNumberType DirectRouting

# Koppel het spraakrouteringsbeleid voor uitgaand bellen
Grant-CsOnlineVoiceRoutingPolicy -Identity "j.devries@contoso.local" `
    -PolicyName "NL-Nationaal-Internationaal"
```

> [!VERIFIEER] De benodigde licenties (zoals Microsoft Teams Phone Standard en eventuele Teams Shared Device-licenties) en PowerShell-cmdlets in de `MicrosoftTeams`-module wijzigen geregeld per versie. Controleer altijd de actuele moduleversie met `Get-Module -ListAvailable MicrosoftTeams`.

## Voorbeeld

Verificatie van de ingerichte SBC `sbc-01.contoso.local` (`10.20.10.50`) en de geactiveerde gebruikerslijn na het uitvoeren van het migratiescript.

```text output
Identity                 : sbc-01.contoso.local
Enabled                  : True
SipSignalingPort         : 5061
MaxConcurrentSessions    : 100
TlsStatus                : Healthy (Certificate valid until 2027-11-30)

UserPrincipalName        : j.devries@contoso.local
LineURI                  : tel:+31205550142
EnterpriseVoiceEnabled   : True
OnlineVoiceRoutingPolicy : NL-Nationaal-Internationaal
```

## Veelvoorkomende fouten

- TLS-inspectie of deep packet inspection op de firewall actief laten voor Teams-mediaverkeer, wat direct leidt tot haperend geluid of wegvallende gesprekken.
- Noodnummers (`112`) en locatiegegevens (Emergency Calling) niet testen voorafgaand aan livegang.
- Vergeten om oude analoge apparatuur zoals deurintercoms, alarmlijnen of faxapparaten apart in kaart te brengen tijdens de inventarisatie.
- Nummerportering inplannen zonder vooraf de Auto Attendants (keuzemenu's) en Call Queues (belgroepen) met testnummers te verifiëren.

## Controle achteraf

Controleer na inrichting of spraak actief staat voor alle gemigreerde gebruikers en voer zowel een inkomende als uitgaande testoproep uit via het Call Quality Dashboard.

```powershell safe
Get-CsOnlineUser -Identity "j.devries@contoso.local" |
    Select-Object UserPrincipalName, LineURI, EnterpriseVoiceEnabled, OnlineVoiceRoutingPolicy
```
---
id: ontwerp-audit-readiness-bewijsstukken-dossier
title: Audit-readiness en bewijsstukken-dossier opzetten
category: ontwerp
subcategory: Governance en compliance
description: Gestructureerd sjabloon en verzamelproces voor een volledig bewijsstukken-dossier ter voorbereiding op IT- en beveiligingsaudits.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 27001, NIS2, PowerShell, Git, Logging]
tags: [audit, audit-readiness, bewijsstukken, evidence, iso 27001, compliance, dossier, controle, wijzigingslog, toegangsbeoordeling, logging, governance]
wp: [B1-K1-W3, B1-K3-W2, P2-K2-W2]
related: [avg-gdpr-privacy-voor-it-beheer, wijzigingsbeheer-rfc-sjabloon, ontwerp-archiveringsbeleid-koude-opslag-kosten, technische-risicoanalyse]
status: practice
errorcodes: []
source: ISO/IEC 27001 Information Security Management | https://www.iso.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit sjabloon om gedurende het jaar continu bewijsstukken (evidence) te verzamelen voor een interne controle, ISO 27001-certificering of NIS2-toetsing. Door bewijs gestructureerd en tijdgestempeld vast te leggen voorkom je last-minute zoekwerk en toon je aantoonbaar aan dat beveiligings- en beheermaatregelen niet alleen op papier bestaan maar ook werken in de praktijk.

## Dossierstructuur en bewijscategorieën

Een auditor beoordeelt zowel opzet (is er beleid?), bestaan (is de maatregel ingericht?) als werking (wordt de maatregel consequent uitgevoerd?). Koppel daarom elke categorie aan een vaste bron, frequentie en eigenaar.

| Domein | Vereist bewijsstuk | Bron | Frequentie | Eigenaar |
| :--- | :--- | :--- | :--- | :--- |
| Toegangsbeheer | Kwartaalreview beheerdersrechten en in- en uitdienstmeldingen | Active Directory / Entra ID | Per kwartaal | IAM-beheerder |
| Wijzigingsbeheer | Goedgekeurde RFC's inclusief testresultaat en terugvalplan | TOPdesk / Jira | Doorlopend | Change Manager |
| Back-up en herstel | Hersteltestrapport met gemeten RTO en RPO | Back-upserver | Per kwartaal | Systeembeheerder |
| Patchbeheer | Overzicht patchstatus en afgehandelde kwetsbaarheden | WSUS / Intune / Scanner | Maandelijks | Security Officer |
| Incidenten | Incidentlogboek met oorzaakanalyse van P1/P2-storingen | ITSM / SIEM | Per incident | Incident Manager |

## Mapstructuur en naamgevingsconventie

Bewaar bewijsstukken in een alleen-lezen archiefmap of SharePoint-bibliotheek met versiebeheer. Gebruik een vaste naamgeving met datum, domeincode en onderwerp zodat een auditor elk bestand binnen seconden terugvindt.

```text safe
Audit-Dossier-2026/
├── 00-Index-Bewijsmatrix.csv
├── 01-Toegangsbeheer/
│   ├── 2026-Q1_IAM_DomainAdmins-Export.csv
│   └── 2026-Q1_IAM_Review-Akkoord-Manager.pdf
├── 02-Wijzigingsbeheer/
│   └── 2026-11_CHG_RFC-2026-089-Firewall-Goedkeuring.pdf
├── 03-Backup-Herstel/
│   └── 2026-Q4_BKP_Hersteltest-SRV-SQL-01.pdf
└── 04-Patchbeheer-Logging/
    └── 2026-11_PAT_Kwetsbaarheidsscan-Samenvatting.csv
```

> [!VERIFIEER] De exacte lijst met verplichte bewijsstukken hangt af van het toepasselijke normenkader (zoals ISO 27001:2022, BIO, SOC 2 of NIS2) en de eigen Verklaring van Toepasselijkheid (VvT). Stem de bewijsmatrix vooraf af met de kwaliteitsmanager of auditor.

## Automatisch bewijsstukken exporteren

Automatiseer terugkerende exports en voorzie elk bestand van een tijdstempel en SHA-256-hash om integriteit aan te tonen.

```powershell safe
$datum = Get-Date -Format "yyyy-MM-dd"
$uitvoerMap = "C:\Audit\2026\01-Toegangsbeheer"
New-Item -ItemType Directory -Path $uitvoerMap -Force | Out-Null

$csvPad = Join-Path $uitvoerMap "${datum}_IAM_DomainAdmins-Export.csv"
Get-ADGroupMember -Identity "Domain Admins" |
    Select-Object Name, SamAccountName, ObjectClass |
    Export-Csv -Path $csvPad -NoTypeInformation -Encoding UTF8

Get-FileHash -Path $csvPad -Algorithm SHA256 |
    Select-Object Algorithm, Hash, Path |
    Format-List
```

## Voorbeeld

Uitvoer van een geautomatiseerde bewijsexport vanaf domeincontroller `SRV-DC-01.contoso.local` (`10.20.10.5`) voor de kwartaalcontrole op beheerdersaccounts.

```text output
Bronserver : SRV-DC-01.contoso.local (10.20.10.5)
Exportdatum: 2026-12-02 10:15:04 CET
Leden gevonden in 'Domain Admins': 3 (adm-jdevries, adm-mbakker, breakglass-01)

Algorithm : SHA256
Hash      : 8F4C2B91D0A3E77564B92E1C4A0F8821D34E90A1C7B2E64123D890FA71C5B204
Path      : C:\Audit\2026\01-Toegangsbeheer\2026-12-02_IAM_DomainAdmins-Export.csv
```

## Veelvoorkomende fouten

- Bewijsstukken pas een week voor de audit verzamelen, waardoor historische logs inmiddels zijn overschreven door retentielimieten.
- Losse schermafbeeldingen opslaan zonder zichtbare datum, tijd, hostnaam of context, waardoor de auditor het bewijs niet kan verifiëren.
- Geen bewijs bewaren van opvolging wanneer een kwartaalreview een oud account of een mislukte back-up aan het licht brengt.
- Gevoelige wachtwoorden, API-sleutels of overbodige persoonsgegevens mee-exporteren in een auditdossier dat met externe partijen wordt gedeeld.

## Controle achteraf

Controleer maandelijks of elke verplichte map recente bewijsstukken bevat en of alle bestanden voorzien zijn van een geldige controlehash.

```powershell safe
Get-ChildItem -Path "C:\Audit\2026" -File -Recurse |
    Select-Object DirectoryName, Name, LastWriteTime, Length |
    Sort-Object DirectoryName, Name |
    Format-Table -AutoSize
```
