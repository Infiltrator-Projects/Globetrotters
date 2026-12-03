from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).parent
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1600,'height':1000},accept_downloads=True); errors=[];page.on('pageerror',lambda e:errors.append(str(e))); page.set_content((p/'Globetrotters.html').read_text());page.select_option('#count','2');page.locator('#seats select').nth(1).select_option('Human');page.click('#start');assert page.locator('#game').is_visible();assert page.locator('#actions button').count()==2; page.locator('#actions button').first.click();assert page.evaluate('g.p.home!==null');
    assert page.locator('#map svg .place').count()==140
    assert page.locator('#map .countries > path').count()==177
    assert page.evaluate("[...document.querySelectorAll('#map .countries > path')].every((p,i)=>p.getAttribute('d')===BOARD_ART[i].d&&p.getAttribute('fill')===BOARD_ART[i].fill)")
    assert page.locator('#map .printed-panel .printed-title').all_text_contents()==['ADVENTURE','ADVENTURE','TRAVEL AGENT','JACKPOT']
    assert page.locator('.pawn-mini').count()==2
    assert page.locator('#deckArt svg.adventure-card').count()==2
    assert page.locator('#deckArt svg.airline-card').count()==1
    assert page.locator('#deckArt img, #private img').count()==0
    assert page.locator('#private svg.cheque-card').count()==1
    assert page.locator('#deckArt .ticket-city').all_text_contents()==['JAKARTA','KINSHASA']
    assert page.evaluate("Array.from(document.querySelectorAll('#deckArt .ticket-city')).every(t=>t.getCTM().a>0&&t.getCTM().d>0)")

    page.click('#photoView');assert page.locator('#map .original-photo').is_visible();page.wait_for_function("document.querySelector('#map img').naturalWidth===1600")
    page.select_option('#boardZoom','1.8');assert page.locator('#map img').evaluate('(el)=>el.style.width')=='180%';page.click('#routeView');assert page.locator('#map svg').is_visible();page.select_option('#boardZoom','1');page.check('#allLabels');assert page.locator('#map .city-label').count()==140;page.uncheck('#allLabels');
    before=page.evaluate('JSON.stringify(g.s)')
    with page.expect_download() as event:page.click('#save')
    saved=Path(event.value.path()).read_bytes();assert json.loads(saved)==json.loads(before)
    page.locator('#actions button').first.click();page.locator('#file').set_input_files({'name':'save.json','mimeType':'application/json','buffer':saved});page.wait_for_function('(s)=>JSON.stringify(g.s)===s',arg=before);page.click('#theme');assert not page.locator('body').evaluate("el=>el.classList.contains('classic')");page.click('#theme');assert page.locator('body').evaluate("el=>el.classList.contains('classic')")
    page.evaluate("g=new Game([{name:'Human',ai:false},{name:'Computer',ai:true}],()=>0.4);g.s.i=0;g.p.home='Seattle';g.p.loc='Seattle';g.s.phase='ready';g.random=Math.random;render()")
    page.get_by_role('button',name='Work · earn $200',exact=True).click();assert page.get_by_role('button',name='Pass to next player').is_visible();page.get_by_role('button',name='Pass to next player').click();page.wait_for_function('g.s.turn>=3',timeout=30000);assert not errors,errors
    page.screenshot(path='/mnt/data/Globetrotters_0.4.2_preview.png',full_page=True)
    page.click('#photoView');page.screenshot(path='/mnt/data/Globetrotters_0.4.2_original_board.png',full_page=True);assert not errors,errors
    print('PASS Chromium: 140 playable destinations, original board and vector game components, zoom, all labels, save/load, palette switch, work/pass and AI turn; no JS errors.');b.close()
