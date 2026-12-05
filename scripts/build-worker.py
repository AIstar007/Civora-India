from pathlib import Path
import json,base64,mimetypes
root=Path(__file__).resolve().parents[1]
out=root/'dist/server/index.js'
out.parent.mkdir(exist_ok=True)
assets={'/'+p.name:[mimetypes.guess_type(p.name)[0] or 'application/octet-stream',base64.b64encode(p.read_bytes()).decode()] for p in sorted((root/'dist').iterdir()) if p.is_file()}
out.write_text('const assets='+json.dumps(assets,separators=(',',':'))+';\n'+(root/'worker/service.mjs').read_text().replace("import {bankWindows} from './exam-windows.mjs';",(root/'worker/exam-windows.mjs').read_text()).replace("import {catalogResponse} from './catalog.mjs';",(root/'worker/catalog.mjs').read_text()).replace("import {boardSources,boardResponse} from './bulletins.mjs';",(root/'worker/bulletins.mjs').read_text().replace("import {districtItems} from './district.mjs';",(root/'worker/district.mjs').read_text()).replace("import districtSources from './district-sources.json' with {type:'json'};","const districtSources="+(root/'worker/district-sources.json').read_text()+";")).replace("import {nearbyResponse} from './nearby.mjs';",(root/'worker/nearby.mjs').read_text()))
