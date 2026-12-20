/* uitleg: tab #uitleg (S3 in het kort, werkwijze, voorbeeld, begrippen, vragen) en een uitklapbare uitleg boven elk onderdeel. */
{
const S3=window.S3;
if(S3){
const S=S3.state,{esc,STAGES,STEPS}=S3.util;
const U={open:{}};

const css=`
.ul-kop{max-width:70ch;margin-bottom:20px}
.ul-kop h2{font-size:28px;letter-spacing:-.02em}
.ul-kop p{font-size:18px;line-height:1.5}
.ul-video{display:flex;gap:16px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:12px;color:inherit;text-decoration:none;max-width:560px}
.ul-video:hover b{text-decoration:underline}
.ul-video:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.ul-video img{border-radius:8px;display:block;height:auto;width:38%;max-width:200px}
.ul-inh{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}
.ul-sec{margin-bottom:20px;scroll-margin-top:70px}
.ul-sec p,.ul-sec li{max-width:72ch}
.ul-route{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.ul-route li{background:var(--soft);border-radius:10px;padding:14px;border-top:4px solid var(--c);display:grid;gap:6px;align-content:start}
.ul-route h3{margin:0}
.ul-route p{margin:0}
.ul-vb{display:grid;gap:4px 18px;grid-template-columns:120px minmax(0,1fr);margin:14px 0 0}
.ul-vb dt{font-weight:500;border-left:4px solid var(--c);padding-left:10px}
.ul-vb dd{margin:0 0 12px;max-width:68ch}
@media(max-width:600px){.ul-vb{grid-template-columns:minmax(0,1fr)}}
.ul-stap{margin:12px 0 0;padding-left:24px;display:grid;gap:8px}
.ul-verschil{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));margin-top:14px}
.ul-verschil div{background:var(--soft);border-radius:10px;padding:14px}
.ul-verschil p{margin:0 0 6px}
.ul-sec dl.pr{grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:12px 28px;margin-top:10px}
.ul-vr{border-top:1px solid var(--line)}
.ul-vr summary,.ul-help summary{cursor:pointer;font-weight:500;min-height:44px;display:flex;align-items:center;gap:8px}
.ul-vr summary::before,.ul-help summary::before{content:"+";font-weight:700;color:var(--accink);width:14px;flex:none}
.ul-vr[open] summary::before,.ul-help[open] summary::before{content:"−"}
.ul-vr summary:focus-visible,.ul-help summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:6px}
.ul-vr p{margin:0 0 14px 22px}
.ul-help{margin:0 0 16px;font-size:15px}
.ul-help>div{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 16px}
.ul-help p{margin:0 0 8px;max-width:75ch}
.ul-help ol{margin:0 0 10px;padding-left:22px;display:grid;gap:4px;max-width:75ch}
body.meet .ul-help{display:none}
`;
const st=document.createElement('style');st.id='ul-css';st.textContent=css;document.head.append(st);

/* ---------- uitleg per onderdeel ---------- */
const HELP={
  overzicht:['Hier zie je in één blik wat nu aandacht vraagt en hoe de kringen ervoor staan.',['Begin linksboven. Rood is te laat, geel mist nog iets. De knop brengt je naar de juiste plek.','Klik op een cirkel om alleen die kring te zien.','Wil je meer weten? Open onderaan Alle cijfers.']],
  backlog:['De backlog is de gezamenlijke lijst van alles wat aandacht vraagt. Iedereen in de kring mag iets toevoegen.',['Meld een spanning: iets wat je opvalt, dwarszit of een kans. Eén zin is genoeg.','Open het item en beschrijf de situatie, waarom die ertoe doet en wat er nodig is. Nog geen oplossing.','Geef een prioriteit en breng het item in een overleg in.']],
  voorstel:['Hiermee maak je samen een voorstel, zodat niet één persoon alles hoeft te bedenken.',['Controleer eerst of iedereen de driver en wat er nodig is begrijpt.','Verzamel vragen en daarna ideeën.','Kies een paar mensen (tuners) die er een voorstel van maken. Daarna volgt het consentbesluit.']],
  agenda:['Hier plan en leid je het overleg van je kring.',['Plan een overleg en kies punten uit de backlog.','Begin met een check-in, bespreek de punten één voor één en sluit af met een retrospective.','De facilitator bewaakt de stappen en de tijd.']],
  overleg:['Hier neem je samen een besluit over één punt. De app leidt je door negen stappen.',['Zet dit scherm op een groot scherm, zodat iedereen meekijkt.','Volg de stappen op volgorde. Eerst begrijpen, dan pas reageren.','Een bezwaar is welkom: het laat zien hoe het voorstel beter kan.']],
  besluiten:['Het logboek van wat jullie hebben afgesproken, met de datum waarop je terugkijkt.',['Zoek op wat er is afgesproken en waarom.','Evalueer een besluit als de datum is bereikt: houden, aanpassen of beëindigen.','Zie je tussendoor dat een besluit schade doet? Meld dan een bezwaar tegen het besluit.']],
  domeinen:['Een domein is een afgebakend gebied waarover een persoon of kring zelf mag beslissen.',['Benoem het gebied en bij wie het belegd is.','Beschrijf het doel, de verantwoordelijkheden en de grenzen.','Kijk af en toe terug of de afbakening nog klopt.']],
  rollen:['Een rol is een taakgebied dat iemand voor een afgesproken termijn op zich neemt. Een rol is geen functie.',['Beschrijf waarom de rol nodig is en wat erbij hoort.','Kies samen iemand via een selectie: iedereen draagt iemand voor en vertelt waarom.','Plan een rolreview om terug te kijken en van elkaar te leren.']],
  review:['In een rolreview kijk je samen met de rolhouder terug op de rol.',['De rolhouder begint steeds: eerst wat goed gaat, dan wat beter kan.','Daarna vullen de anderen aan.','Maak samen een ontwikkelplan en vraag er consent op.']],
  kring:['Een kring is een groep mensen die samen over een gebied beslist. Hier beheer je wie erbij hoort.',['Voeg de leden toe.','Kies een facilitator en een notulist.','Heeft de kring een bovenliggende kring? Kies dan een vertegenwoordiger die daar meepraat.']],
  organisatie:['Hier zie je hoe de kringen samenhangen en wat er tussen kringen speelt.',['Kies eenmalig de soort organisatie: de voorbeelden en de AI-coach passen zich aan.','Kies een weergave: cirkels, structuur, mensen of stand van zaken.','Elke cirkel is een kring. Klik erop om leden, cijfers en rollen te zien.','De oranje stip op de rand is de vertegenwoordiger: die hoort bij beide kringen.','Bekijk welke evaluaties eraan komen en welke punten zijn doorgezet.']],
  verslag:['Hier maak je een verslag voor wie er niet bij was.',['Kies de kring en de periode.','Kopieer of download het verslag. Lees het na voordat je het deelt.','Een back-up van alle gegevens maakt de beheerder onder Beheer, Gegevens.']],
  beheer:['Hier stel je de app in voor de hele organisatie. Alleen beheerders zien dit.',['Geef de organisatie een naam en kies de soort organisatie: de woorden in de app passen zich aan.','Kies de standaardtermijnen voor evaluaties en rollen.']],
  'beheer-mensen':['Alle kringen en mensen op één plek.',['Zoek een persoon en zie in welke kringen en rollen die zit.','Wijzig een naam overal tegelijk, of haal iemand uit alle kringen.']],
  'beheer-gebruikers':['Wie mag inloggen, en wat mag die persoon?',['Voeg een collega toe en geef het eenmalige wachtwoord door, liefst mondeling.','Kies de rol: beheerder, lid of lezer.','Gaat iemand weg? Zet het account uit of verwijder het.']],
  'beheer-gegevens':['Back-ups, terugzetten en opruimen.',['Maak regelmatig een back-up en bewaar die op een veilige plek.','Zet een back-up terug als er iets mis is gegaan.','Wissen kan niet ongedaan worden gemaakt: maak eerst een back-up.']],
  'beheer-berichten':['Hier lees je de vragen die via het contactformulier op de landingspagina binnenkomen.',['Beantwoorden opent je eigen mailprogramma.','Wil je een melding per e-mail? Zet CONTACT_WEBHOOK in .env.']],
  'beheer-coach':['Hier zie je of de AI-coach aan staat en via welke dienst.',['De coach zet je aan op de server, met instellingen in het bestand .env.','Sleutels zie je hier nooit.']]
};
function help(v){
  const h=HELP[v?.key];if(!h)return '';
  return `<details class="ul-help" data-ulh="${esc(v.key)}"${U.open[v.key]?' open':''}><summary>Hoe werkt dit?</summary><div><p>${esc(h[0])}</p><ol>${h[1].map(t=>`<li>${esc(t)}</li>`).join('')}</ol><p style="margin:0"><a href="#uitleg">Meer over de werkwijze en de begrippen</a></p></div></details>`;
}
S3.hook('viewTop',help);
// Onthoud wat open staat: de pagina wordt opnieuw getekend zodra een collega iets wijzigt.
document.addEventListener('toggle',e=>{const k=e.target.dataset?.ulh;if(k&&e.target.isConnected)U.open[k]=e.target.open},true);

/* ---------- pagina ---------- */
const FASE={
  spanning:['Iemand merkt iets op: een probleem, ergernis of kans.','Iedereen','backlog'],
  driver:['Jullie maken helder wat er gebeurt, waarom dat ertoe doet en wat er nodig is. Nog zonder oplossing.','De melder, met hulp van de kring','backlog'],
  voorstel:['Er komt een eerste idee, klein genoeg om uit te proberen.','Een paar mensen uit de kring','backlog'],
  consent:['De kring bespreekt het voorstel en verbetert het tot niemand meer een bezwaar heeft.','De hele kring','agenda'],
  besluit:['Jullie doen wat is afgesproken en kijken op de afgesproken datum of het werkt.','De mensen die in het besluit staan','besluiten'],
  klaar:['Het punt is geëvalueerd of gesloten. Levert het iets nieuws op, dan meld je een nieuwe spanning.','De kring','besluiten']};
const VB={
  spanning:'“Klanten krijgen van ons steeds verschillende levertijden te horen.”',
  driver:'Situatie: verkoop en klantenservice gebruiken elk een eigen lijst. Waarom het ertoe doet: klanten bellen meerdere keren en verliezen vertrouwen. Wat nodig is: één betrouwbare levertijd, voor iedereen gelijk.',
  voorstel:'Vier weken proberen: de planner werkt elke ochtend voor 9 uur één gedeeld overzicht bij. Verkoop en klantenservice gebruiken alleen dat overzicht.',
  consent:'Sam heeft een bezwaar: om 12 uur wijzigt de planning, dus ’s middags klopt het overzicht niet meer. De kring past het voorstel aan: bijwerken om 9 uur én om 12 uur. Nu heeft niemand nog een bezwaar.',
  besluit:'Het besluit staat in het logboek, met de planner als verantwoordelijke, een evaluatie over vier weken en een criterium: minder herhaalde telefoontjes over levertijden.',
  klaar:'Na vier weken zijn er duidelijk minder telefoontjes. De kring houdt de afspraak en kijkt over een half jaar opnieuw.'};
const BEGR=[
  ['Spanning','Het gevoel dat er iets niet klopt of beter kan. Het startpunt van verandering.'],
  ['Driver','Wat iemand of een groep beweegt om te reageren: een situatie en waarom die ertoe doet.'],
  ['Requirement','Wat er nodig is om goed op de driver te reageren. Een gewenste toestand, nog geen oplossing.'],
  ['Consent','Er zijn geen bezwaren meer tegen een voorstel: het is goed genoeg voor nu en veilig genoeg om te proberen.'],
  ['Bezwaar','Een argument dat laat zien dat een voorstel of besluit gevolgen of risico’s heeft die de organisatie liever vermijdt, of dat het op een waardevolle manier beter kan.'],
  ['Zorg','Een vermoeden dat je (nog) niet als bezwaar kunt onderbouwen. Het houdt een besluit niet tegen, maar je bewaart het voor de evaluatie.'],
  ['Voorkeur','Wat je persoonlijk prettiger vindt. Geen bezwaar.'],
  ['Kring','Een groep gelijkwaardige mensen die samen over een domein beslist.'],
  ['Domein','Een afgebakend gebied van invloed, werk en beslissingen.'],
  ['Rol','Een domein dat bij één persoon is belegd, voor een afgesproken termijn.'],
  ['Delegator','De persoon of groep die een domein bij een ander belegt en daarvoor verantwoordelijk blijft.'],
  ['Facilitator','Begeleidt het overleg en bewaakt de stappen. Heeft niet meer te zeggen dan de anderen.'],
  ['Vertegenwoordiger','Praat namens de eigen kring mee in een andere kring en neemt informatie mee terug.'],
  ['Tuner','Iemand die van de verzamelde ideeën een voorstel maakt.'],
  ['Backlog','De geordende lijst van punten die de kring nog wil oppakken.'],
  ['Evaluatie','Het moment waarop je bekijkt of een besluit werkt. Je houdt het, past het aan of beëindigt het.'],
  ['Retrospective','Kort terugkijken op het overleg zelf: wat ging goed en wat kan beter?']];
const PRINC=[
  ['Effectiviteit','Besteed alleen tijd aan wat je dichter bij je doel brengt.'],
  ['Consent','Zoek bezwaren actief op, neem ze serieus en verwerk ze.'],
  ['Empirisme','Toets aannames door te proberen en te meten.'],
  ['Continu verbeteren','Verander in kleine stappen en leer steeds bij.'],
  ['Gelijkwaardigheid','Betrek mensen bij besluiten die hen raken.'],
  ['Transparantie','Maak informatie toegankelijk, tenzij er een goede reden is om dat niet te doen.'],
  ['Verantwoordelijkheid','Doe wat nodig is en wat je hebt afgesproken, en spreek elkaar daarop aan.']];
const VRAAG=[
  ['Moet iedereen het eens zijn?','Nee. Bij consensus moet iedereen vóór zijn. Bij consent is de vraag of iemand een bezwaar heeft. Het hoeft dus niet de beste oplossing te zijn, zolang het goed genoeg is en veilig genoeg om te proberen.'],
  ['Kan één persoon alles blokkeren?','Niet zonder argument. De groep toetst of het argument een bezwaar is. Is dat zo, dan passen jullie het voorstel samen aan. “Ik wil het niet” is op zichzelf geen bezwaar.'],
  ['Moeten we voor alles consent vragen?','Nee. Binnen je eigen rol of domein beslis je zelf. Gebruik consent voor afspraken die de kring raken.'],
  ['Moeten we heel S3 invoeren?','Nee. S3 is een verzameling werkvormen (patronen). Kies wat nu helpt en begin klein, bijvoorbeeld met de backlog en één consentbesluit.'],
  ['Wat als een besluit niet blijkt te werken?','Wacht dan niet tot de evaluatiedatum. Meld een bezwaar tegen het besluit; het komt dan als nieuw punt in de backlog.'],
  ['Wat doet de coach?','De coach is AI die helpt formuleren en meedenkt, bijvoorbeeld over de vraag of iets een bezwaar is. De coach kan fouten maken en beslist niets: dat doet de kring. Wat je invult bij dat onderdeel gaat naar de AI-dienst, dus vermijd onnodige persoonsgegevens. Zie je geen coachknoppen, dan staat de coach uit.'],
  ['Wie kan zien wat ik invul?','Bovenaan de pagina staat of de gegevens gedeeld zijn of alleen in jouw browser staan. Zijn ze gedeeld, dan kan iedereen met toegang tot de app alles lezen. Werkt jullie app met accounts, dan bepaalt je rol wat je mag: een lezer kan alleen lezen, een lid kan ook wijzigen en een beheerder regelt daarnaast de instellingen en de accounts.']];
const COACH=[
  ['Backlog','Open een punt. De coach zet de spanning om in een driver.'],
  ['Voorstel vormen','Bij Schrijven. De coach maakt van alle inbreng een concept.'],
  ['Overleg, stap 2','De coach schetst een eerste voorstel.'],
  ['Overleg, stap 6','De coach denkt mee of een argument een bezwaar is.'],
  ['Rollen en rolreview','De coach helpt met doel en taken, en met een ontwikkelplan.'],
  ['Verslag','De coach schrijft een samenvatting zonder namen.']];
const SEC=[['s3','Wat is S3?'],['start','Beginnen'],['route','Van spanning tot besluit'],['vb','Voorbeeld'],['consent','Consentbesluit'],['begrip','Begrippen'],['ai','AI-coach'],['vraag','Veelgestelde vragen']];
const sec=(k,t,b)=>`<section class="card ul-sec" id="ul-${k}" tabindex="-1"><h2>${t}</h2>${b}</section>`;
const dl=a=>`<dl class="pr">${a.map(([t,d])=>`<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`;

function view(){
  return `<div class="ul-kop"><h2>Uitleg</h2><p>Sociocratie 3.0 helpt jullie om samen goede afspraken te maken en ze steeds te verbeteren. Deze app leidt je er stap voor stap doorheen. Voorkennis is niet nodig.</p>${window.S3LOCAL&&!window.S3DEMO?'<p><a href="?demo#overzicht">Open de demo</a> en klik rond in een verzonnen organisatie.</p>':''}${window.S3LOCAL?'<a class="ul-video" href="video/instructie.mp4" target="_blank" rel="noopener"><img src="video/instructie.jpg" alt="" width="200" height="113"><span><b>Bekijk de instructievideo</b><br><span class="small mut">Ruim 3 minuten, met ondertiteling. Opent in een nieuw tabblad.</span></span></a>':''}</div>
  <div class="ul-inh" role="group" aria-label="Ga naar">${SEC.map(([k,t])=>`<button type="button" class="b o" data-act="ulGa" data-k="${k}">${t}</button>`).join('')}</div>`
  +sec('s3','Wat is Sociocratie 3.0?',`<p>Sociocratie 3.0, kortweg S3, is een verzameling werkvormen om samen te werken en te beslissen. Het idee: wie iets opmerkt, brengt het in. De mensen die het raakt, beslissen samen. En elk besluit is een experiment waar je op terugkijkt.</p><h3 style="margin-top:16px">De zeven principes</h3>${dl(PRINC)}`)
  +sec('start','Beginnen met je team',`<ol class="ul-stap"><li><b>Maak je kring compleet.</b> Voeg bij <a href="#kring">Kring</a> de leden toe en kies een facilitator.</li><li><b>Verzamel spanningen.</b> Laat iedereen één of twee punten melden in de <a href="#backlog">Backlog</a>.</li><li><b>Kies één klein punt.</b> Maak samen helder wat er speelt en wat er nodig is.</li><li><b>Plan een overleg</b> bij <a href="#agenda">Vergadering</a> en neem jullie eerste consentbesluit.</li><li><b>Kijk terug</b> op de afgesproken datum, bij <a href="#besluiten">Besluiten</a>.</li></ol>`)
  +sec('route','Van spanning tot besluit',`<p>Elk punt doorloopt zes fasen. De kleuren zijn overal in de app hetzelfde.</p><ol class="ul-route">${STAGES.map((s,i)=>`<li data-s="${s.k}"><h3>${i+1}. ${esc(s.t)}</h3><p>${esc(FASE[s.k][0])}</p><p class="small mut">Wie: ${esc(FASE[s.k][1])}</p><p class="small"><a href="#${FASE[s.k][2]}">Waar: ${{backlog:'Backlog',agenda:'Vergadering',besluiten:'Besluiten'}[FASE[s.k][2]]}</a></p></li>`).join('')}</ol>`)
  +sec('vb','Een voorbeeld van begin tot eind',`<p class="mut">Een verzonnen team met een herkenbaar probleem.</p><dl class="ul-vb">${STAGES.map(s=>`<dt data-s="${s.k}">${esc(s.t)}</dt><dd>${esc(VB[s.k])}</dd>`).join('')}</dl>`)
  +sec('consent','Zo werkt een consentbesluit',`<p>De vraag is niet “is iedereen vóór?”, maar “ziet iemand een reden waarom we dit niet zouden moeten proberen, of hoe het duidelijk beter kan?”. Er zijn drie soorten reacties:</p>
    <div class="ul-verschil"><div><p><b>Bezwaar</b></p><p>“Om 12 uur wijzigt de planning. Daarna geven we verkeerde levertijden door.”</p><p class="small mut">Onderbouwd risico. Pas het voorstel aan.</p></div><div><p><b>Zorg</b></p><p>“Misschien vergeten mensen het overzicht te gebruiken.”</p><p class="small mut">Nog geen aanwijzing. Bewaar het voor de evaluatie.</p></div><div><p><b>Voorkeur</b></p><p>“Ik werk liever met een ander programma.”</p><p class="small mut">Persoonlijke smaak. Het voorstel kan door.</p></div></div>
    <h3 style="margin-top:20px">De negen stappen</h3><ol class="ul-stap">${STEPS.map(s=>`<li><b>${esc(s.t)}.</b> ${esc(s.h)}</li>`).join('')}</ol>`)
  +sec('begrip','Begrippen',dl(BEGR))
  +sec('ai','De AI-coach',`<p>${S3.ai?'<span class="chip ok">Staat aan</span> Je herkent de coach aan de knoppen die beginnen met “AI-coach:”.':'<span class="chip">Staat uit</span> Er is geen AI gekoppeld. De beheerder kan dat instellen; daarna verschijnen er knoppen die beginnen met “AI-coach:”.'}</p>${dl(COACH)}<p class="small mut">De coach doet een voorstel, de kring beslist. Controleer de tekst altijd en vul geen onnodige persoonsgegevens in.</p>`)
  +sec('vraag','Veelgestelde vragen',VRAAG.map(([q,a],i)=>`<details class="ul-vr" data-ulh="v${i}"${U.open['v'+i]?' open':''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join(''))
  +`<p class="small mut">De uitleg is een eigen Nederlandse bewerking van S3. <a href="#bronnen">Bronnen en licentie</a></p>`;
}
S3.on('ulGa',b=>{const el=document.getElementById('ul-'+b.dataset.k);if(el){el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});el.focus({preventScroll:true})}return false});
S3.addView({key:'uitleg',label:'Uitleg',order:90,icon:true,render:view});
}
}
