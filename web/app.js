(function () {
  'use strict';
  const H = window.MiniHMS;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const base = (p) => p.split(/[\\/]/).pop();
  const lc = (s) => (s || '').toLowerCase();
  const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };
  const TEXT_EXT = /\.(hms|basin|met|gage|grid|control|run|pdata|results)$/i;
  const VIEW_EXT = /\.(hms|basin|met|gage|grid|control|run|pdata)$/i;

  // ---------- language ----------
  const I18N = {
    th: {
      darkMode: 'โหมดมืด',
      lede: 'อ่านไฟล์โปรเจกต์ HEC-HMS (.hms, .basin, .met, .gage, .control, .run, .pdata และ .dss) แล้วคำนวณน้ำท่าในเบราว์เซอร์ ไฟล์ทั้งหมดอ่านในเครื่องของคุณ และจะส่งขึ้นเซิร์ฟเวอร์เฉพาะเมื่อคุณเข้าสู่ระบบแล้วกด “บันทึกออนไลน์” เลือกโปรเจกต์ตัวอย่าง (Vara1–8, KSM, castro, river_bend, tenk, tifton) จากเมนูด้านล่าง หรืออัปโหลดโปรเจกต์ของคุณเองทั้งโฟลเดอร์ หรือลากไฟล์มาวางในหน้านี้',
      notice: '<b>ผลเป็นค่าประมาณ ไม่ใช่ HEC-HMS ตัวจริง</b> ตัวคำนวณเขียนขึ้นใหม่ด้วย JavaScript ตามวิธีของ HEC-HMS 4.13 และตรวจแล้วว่าโปรเจกต์ตัวอย่างทุกอันได้ผลตรงกับ HEC-HMS ส่วนวิธีคำนวณที่ยังไม่รองรับจะแจ้งเป็นข้อผิดพลาด ถ้ามีไฟล์ RUN_*.results หน้านี้จะเทียบผลกับ HEC-HMS ให้ดู',
      upFiles: '⭱ อัปโหลดไฟล์', upFilesTip: 'เลือกไฟล์ .hms .basin .met .gage .control .run .pdata .dss .results',
      upFolder: '⭱ อัปโหลดโฟลเดอร์', upFolderTip: 'เลือกโฟลเดอร์โปรเจกต์ HEC-HMS ทั้งโฟลเดอร์',
      run: '▶ รันแบบจำลอง', reset: 'คืนค่าตามไฟล์',
      setupTitle: 'ตั้งค่าการรัน', start: 'วันเวลาเริ่มต้น', end: 'วันเวลาสิ้นสุด',
      fitRain: 'ใช้ช่วงข้อมูลฝนทั้งหมด', revertCtl: 'คืนค่า control ตามไฟล์',
      ctlHint: 'ค่าที่แก้จะมีผลเมื่อกด “รันแบบจำลอง” ไฟล์ .control ด้านล่างจะเปลี่ยนตามค่าที่แก้',
      dropHere: 'ลากไฟล์หรือโฟลเดอร์โปรเจกต์ HEC-HMS มาวางที่นี่',
      mapView: 'แผนที่', mapHint: 'คลิกลุ่มน้ำย่อยหรือ element เพื่อดูกราฟ · ลากเพื่อเลื่อน · ล้อเมาส์เพื่อซูม', mapNoCrs: 'basin model นี้ไม่มีระบบพิกัด (Coordinate System) จึงวางลงบนแผนที่ไม่ได้', mapBadCrs: (n) => `ยังไม่รองรับระบบพิกัด ${n}`, mapLoading: 'กำลังโหลดแผนที่…', mapFail: (m) => 'โหลดแผนที่ไม่ได้: ' + m, mapNoGeo: 'ไม่มีไฟล์ .sqlite ของ basin จึงแสดงเฉพาะตำแหน่ง element', mapDepth: (u) => `ความลึกน้ำท่า (${u})`, mapRunFirst: 'กด “รันโมเดล” เพื่อระบายสีลุ่มน้ำย่อยตามความลึกน้ำท่า', mapStreet: 'แผนที่ถนน', mapSat: 'ภาพดาวเทียม', mapTopo: 'ภูมิประเทศ', mapNone: 'ไม่มีพื้นหลัง',
      netTitle: 'โครงข่ายลุ่มน้ำ', netHint: 'คลิก element เพื่อดูกราฟ · ล้อเมาส์/ลากเพื่อซูมและเลื่อน · ดับเบิลคลิกเพื่อซูมเข้า element',
      listView: 'แสดงเป็นรายการ', listHint: 'พิมพ์ชื่อเพื่อค้นหา · กรองตามชนิด · เรียงลำดับ · คลิกหรือกด ↑ ↓ เพื่อดูกราฟ',
      listSearch: 'ค้นหาชื่อ element…', listKind: 'กรองตามชนิด', listSort: 'เรียงลำดับ', listAll: (n) => `ทุกชนิด (${n})`,
      sortOrder: 'ลำดับการคำนวณ', sortName: 'ชื่อ', sortPeak: 'น้ำสูงสุด', sortArea: 'พื้นที่รับน้ำ', listWeir: 'ฝาย · Weir', listFiltered: (k) => `กรอง: ${k}`,
      cReset: '⟲ ทั้งช่วง', cResetTip: 'แสดงกราฟทั้งช่วงเวลา (ดับเบิลคลิกที่กราฟก็ได้) · ล้อเมาส์ = ซูม · ลาก = เลื่อน',
      sortAsc: 'น้อยไปมาก (A → Z · ต้นน้ำ → ท้ายน้ำ) — กดเพื่อกลับลำดับ', sortDesc: 'มากไปน้อย (Z → A · ท้ายน้ำ → ต้นน้ำ) — กดเพื่อกลับลำดับ',
      listCount: (n, all, u) => `แสดง ${n} จาก ${all} element${u ? ` · ตัวเลข = น้ำสูงสุด (${u})` : ''}`, listNone: 'ไม่พบ element ที่ตรงกับคำค้นหรือตัวกรอง',
      zIn: 'ซูมเข้า', zOut: 'ซูมออก', zSel: 'ซูมไปที่ element ที่เลือก', zFit: 'ขยายแผนผังโครงข่าย (ยังเห็นกราฟอยู่)', zShrink: 'ย่อแผนผังกลับขนาดเดิม',
      tblTitle: 'ผลสรุปทุก element', filesTitle: 'ไฟล์ของโปรเจกต์',
      filesHint: 'จุดสีบนแท็บ = มีค่าที่แก้ในหน้านี้ · ปุ่มดาวน์โหลดจะบันทึกไฟล์ที่แก้แล้ว',
      copy: 'คัดลอก', copied: 'คัดลอกแล้ว', pressCopy: 'กด Ctrl+C', download: 'ดาวน์โหลดไฟล์นี้',
      methodsTitle: 'วิธีคำนวณที่รองรับ',
      methods: '<p><b>ฝน · Specified Average / Weighted Gages</b>อ่านฝนจากไฟล์ .dss ตาม Pathname ใน .gage (ฝนรายช่วงหรือฝนสะสม) แล้วกระจายลงแต่ละ time step แบบเส้นตรงบนกราฟฝนสะสม Weighted Gages ถ่วงน้ำหนักความลึกด้วย Volume Weight และรูปแบบด้วย Temporal Distribution Weight รองรับ HEC-1 weighting, indexing และ depth override</p><p><b>ฝน · Frequency Based Hypothetical</b>สร้างพายุออกแบบจากตารางความลึก–ช่วงเวลา (log-log) วางฝนสลับก่อน/หลัง peak ที่ time step ของ control รองรับ Re-sort และ Depth-Area Reduction แบบ TP-40/TP-49</p><p><b>ฝน · SCS Storm / Hypothetical Storm</b>พายุ 24 ชั่วโมงแบบ SCS Type I, Ia, II, III ความลึกเท่ากันทั้งลุ่มน้ำหรือกำหนดราย subbasin</p><p><b>ฝน · Gridded Precipitation</b>อ่าน grid ฝน (HRAP/SHG) จาก DSS 6 หรือ 7 และไฟล์ grid cell (File-Specified) คำนวณ loss ราย cell และใช้ Modified Clark ราย cell</p><p><b>คายระเหย · Monthly Evaporation</b>ค่า pan × สัมประสิทธิ์รายเดือน กระจายเท่ากันตลอดเดือน</p><p><b>Loss · Initial+Constant / SCS Curve Number / Deficit Constant / Exponential / Green and Ampt / Smith Parlange / Soil Moisture Accounting</b>SMA ใช้ร่วมกับ Canopy และ Surface แบบ Simple โดยแบ่ง sub-step แบบเดียวกับ HEC-HMS</p><p><b>Transform · User-Specified UH / SCS / Clark / Snyder / Modified Clark</b>สร้าง UH ด้วยขั้นตอนเดียวกับ HEC-HMS 4.13 (SCS ใช้ spline, Snyder แปลงเป็น Clark แบบวนซ้ำ)</p><p><b>Baseflow · Recession / Bounded Recession / Monthly Constant / Linear Reservoir / Nonlinear Boussinesq</b>Linear Reservoir รับน้ำจาก groundwater ของ SMA หรือจาก loss ตามสัดส่วน Baseflow Fraction เมื่อใช้ loss แบบอื่น</p><p><b>Routing · Lag / Muskingum / Modified Puls / Muskingum-Cunge / Kinematic Wave / Straddle Stagger</b>Modified Puls ใช้ตาราง Storage-Outflow แบ่ง subreach</p><p><b>Reservoir · Outflow Structures</b>ตาราง Elevation-Storage/Area กับ orifice, culvert (box, circular; วิธี FHWA/HY-8), ปั๊ม Head-Discharge, ogee / broad-crested spillway และ level dam top พร้อม tailwater แบบ Specified Stage · แบบ Outflow Curve (Storage-Outflow, Elevation-Storage-Outflow, Elevation-Area-Outflow) และ Specified Outflow ยังไม่รองรับ Rule-Based, การระเหย, gate และ dam break</p><p><b>Source</b>น้ำไหลเข้าคงที่ จากสถานีวัดน้ำ หรือศูนย์ คูณ Flow Ratio</p><p><b>Diversion · Inflow-Diversion Table / Constant / Specified</b>ผันน้ำตามตาราง ค่าคงที่ หรือสถานีวัดน้ำ จำกัดด้วยอัตราและปริมาตรผันสูงสุด แล้วส่งน้ำที่ผันไปยัง element ปลายทาง</p><p><b>ไฟล์ DSS</b>อ่าน DSS เวอร์ชัน 6 และ 7: time series (รวมที่ถูกบีบอัด), paired data และ grid</p>',
      errTitle: 'รันไม่ได้', noHms: 'ไม่มีไฟล์ .hms', files: (n) => `${n} ไฟล์`,
      noRunFile: '(ไม่มีไฟล์ .run)', custom: '(กำหนดเอง)',
      days: (d) => `${d} วัน`, hours: (h) => `${h} ชั่วโมง`, steps: (n) => `${n} ช่วงเวลา`,
      rainRange: (a, b) => `ข้อมูลฝนมีตั้งแต่ ${a} ถึง ${b}`,
      dt: (m) => m % 1440 === 0 ? `${m / 1440} วัน` : m % 60 === 0 ? `${m / 60} ชั่วโมง` : `${m} นาที`,
      at: (s) => `${s} น.`,
      missingFiles: (list) => `ไม่พบไฟล์ของ ${list} กรุณาอัปโหลดเพิ่ม`,
      gageErr: (g, e) => `สถานีฝน "${g}": ${e}`,
      ran: (n, e, ms) => `รันเสร็จ · ${n} ช่วงเวลา × ${e} element · ${ms} ms`,
      runFail: 'รันไม่ได้', running: 'กำลังรัน…',
      ready: 'พร้อมรัน กด “รันแบบจำลอง” เพื่อคำนวณ',
      pending: 'มีการเปลี่ยนแปลง กด “รันแบบจำลอง” เพื่อคำนวณใหม่',
      staleNote: 'ผลด้านล่างมาจากการรันครั้งก่อน',
      emptyRun: 'ยังไม่มีผล กดปุ่ม “▶ รันแบบจำลอง” ด้านบนเพื่อคำนวณ',
      endBeforeStart: 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น',
      tooMany: (n) => `ช่วงเวลามากเกินไป (${n} ช่วง)`,
      reading: 'กำลังอ่านไฟล์…', readFail: 'อ่านไฟล์ไม่ได้',
      noReadable: 'ไม่พบไฟล์ HEC-HMS ที่อ่านได้ (.hms .basin .met .gage .control .run .pdata .dss .results)',
      noBasin: 'ไม่พบไฟล์ .basin', missingChip: (n) => `ขาด ${n}`, missingTip: 'ไฟล์นี้ถูกอ้างถึงแต่ยังไม่ได้อัปโหลด',
      kPeak: (n) => `น้ำสูงสุด · ${n}`, kVol: (n) => `ปริมาตรน้ำท่า · ${n}`, kRain: 'ฝนเฉลี่ยทั้งลุ่มน้ำ',
      kTime: (s) => `เวลา ${s} น.`, kDepth: (d, u, a, au) => `คิดเป็นความลึก ${d} ${u} บนพื้นที่ ${a} ${au}`,
      kExcess: (e, l, u) => `ฝนส่วนเกิน ${e} ${u} · สูญเสีย ${l} ${u}`,
      kRef: (r) => `เทียบ HEC-HMS · ${r}`,
      kRefLine: (p, u, t) => `HEC-HMS ${p} ${u} เวลา ${t} น.`, edited: 'แก้พารามิเตอร์แล้ว',
      oldRain: (p, u) => `ฝนใน .results (${p} ${u}) ต่างจากข้อมูลฝนปัจจุบัน ผลอาจมาจากการรันครั้งเก่า`,
      noCompare: (r, a, b, i) => `ช่วงเวลาหรือ interval ไม่ตรงกับ RUN_${r}.results (${a} ถึง ${b}${i ? ', ' + i : ''}) จึงไม่เทียบ`,
      netUnit: (u) => `ตัวเลข = น้ำสูงสุด (${u})`,
      kind: { Subbasin: 'ลุ่มน้ำย่อย · Subbasin', Reach: 'ลำน้ำ · Reach', Junction: 'จุดบรรจบ · Junction', Sink: 'จุดออก · Sink', Source: 'แหล่งน้ำ · Source', Reservoir: 'อ่างเก็บน้ำ · Reservoir', Diversion: 'จุดผันน้ำ · Diversion' },
      cMaxElev: (v, u) => `ระดับน้ำสูงสุด ${v} ${u}`, cMaxStor: (v, u) => `เก็บกักสูงสุด ${v} ${u}`, cDivTo: (n) => `ผันไป ${n}`, cDivVol: (v, u) => `ปริมาตรผัน ${v} ${u}`,
      diverted: 'น้ำที่ผัน', structFlow: (s) => `ไหลผ่าน ${s}`,
      cArea: (a, u) => `พื้นที่รับน้ำ ${a} ${u}`, cFrom: (l) => `รับน้ำจาก ${l}`, cTo: (n) => `ไหลไป ${n}`,
      cRain: (v, u) => `ฝน ${v} ${u}`, cExcess: (v, u) => `ส่วนเกิน ${v} ${u}`,
      c0neg: 'Δt < 2KX (C0 ติดลบ)', c2neg: 'Δt > 2K(1−x)',
      observed: (g) => `น้ำท่าตรวจวัด (${g})`, cObs: (g) => `สถานีวัดน้ำ ${g}`, cObsErr: (g, e) => `สถานีวัดน้ำ ${g}: ${e}`,
      fitTitle: 'เทียบกับน้ำท่าตรวจวัด', fitHint: (n, g) => `คำนวณจาก ${n} time step ที่สถานี ${g} มีค่ามากกว่า 0 (แบบเดียวกับ HEC-HMS)`, fitNone: (g) => `สถานี ${g} ไม่มีข้อมูลในช่วงเวลาที่รัน`,
      fObsPeak: 'peak ตรวจวัด', fObsVol: 'ปริมาตรตรวจวัด', fHms: (v) => `HEC-HMS ${v}`,
      outflow: 'น้ำไหลออก', inflow: 'น้ำไหลเข้า', baseflow: 'Baseflow', rain: 'ฝน', excess: 'ฝนส่วนเกิน',
      rainPer: (d, u) => `ฝนราย ${d} (${u})`, rainExcess: 'ฝน / ส่วนเกิน',
      params: 'พารามิเตอร์', paramsOf: (n) => `พารามิเตอร์ · ${n}`, paramsHint: (f) => `แก้ค่าในไฟล์ ${f} แล้วกด “รันแบบจำลอง”`,
      area: 'พื้นที่', noEdit: 'วิธีนี้ยังไม่รองรับการแก้ค่าในหน้านี้',
      noParams: (k) => `${k} ไม่มีพารามิเตอร์ ทำหน้าที่รวมน้ำจาก element ต้นน้ำ`,
      uhInfo: (n, d, u) => `UH "${n}" · ช่วง ${d} · ${u}`, uhMissing: (n) => `ไม่พบ UH "${n}"`,
      fileVal: (v) => `ค่าในไฟล์: ${v}`,
      badRange: (k, a, b) => `ค่า ${k} ต้องอยู่ระหว่าง ${a} ถึง ${b}`,
      tRef: (r, e) => `อ้างอิง = ค่าจาก RUN_${r}.results (HEC-HMS รันเมื่อ ${e})`,
      tNoRef: 'ถ้ามี RUN_*.results ที่ช่วงเวลาตรงกัน จะแสดงคอลัมน์เทียบกับ HEC-HMS',
      thEl: 'Element', thKind: 'ชนิด', thArea: (u) => `พื้นที่ ${u}`, thPeak: (u) => `peak ${u}`, thTime: 'เวลา peak',
      thVol: (u) => `ปริมาตร ${u}`, thDepth: (u) => `ความลึก ${u}`, thRef: 'HEC-HMS peak', thRefTime: 'เวลา', thErr: 'คลาดเคลื่อน',
      dssHead: (n) => `DSS 7 · ${n} records`, dssTs: 'time series', dssPat: 'pattern', dssVals: (n) => `${n} ค่า`, dssSkip: (t) => `ชนิดข้อมูล ${t} (ไม่ได้อ่าน)`,
      unreadable: (e) => 'อ่านไม่ได้: ' + e,
      fDss: 'ไฟล์ไบนารี แสดงรายการ record ที่อ่านได้', fEdited: 'มีค่าที่แก้ในหน้านี้', fAsLoaded: 'ตามไฟล์ที่โหลด',
      resetDone: 'คืนค่าตามไฟล์แล้ว',
      loadingDefault: (n) => `กำลังโหลดโปรเจกต์ ${n}…`, projTip: 'เลือกโปรเจกต์ตัวอย่าง', uploaded: (n) => `${n} (อัปโหลด)`,
      defaultFail: (e) => `โหลดโปรเจกต์ตัวอย่างไม่ได้ (${e}) ถ้าเปิดไฟล์จากเครื่องโดยตรง ให้ใช้ปุ่มอัปโหลดโฟลเดอร์แทน`,
      loadFail: (n, s) => `โหลด ${n} ไม่ได้ (${s})`,
      project: 'โปรเจกต์',
      rainTitle: 'ข้อมูลฝน', rainScale: 'ตัวคูณฝน (%)',
      rainImport: '⭱ นำเข้าฝน CSV', rainImportTip: 'แทนฝนของสถานีด้วยข้อมูลจากไฟล์ CSV (ไฟล์ .dss เดิมไม่ถูกแก้)',
      rainExport: '⭳ ส่งออกฝนเป็น CSV', rainExportTip: 'บันทึกฝนที่ใช้อยู่ในช่วงเวลาที่รัน เพื่อแก้ใน Excel แล้วนำเข้ากลับ',
      rainClear: 'ใช้ฝนตามไฟล์',
      rainFormat: 'รูปแบบ CSV: คอลัมน์แรกเป็นวันเวลา (<code>2023-09-01 07:00</code> หรือ <code>01/09/2023 07:00</code> วัน/เดือน/ปี ปี พ.ศ. ได้) คอลัมน์ถัดไปเป็นฝนรายช่วงของแต่ละสถานี หัวคอลัมน์เป็นชื่อสถานีตามไฟล์ .gage ใส่หน่วยในวงเล็บได้ เช่น <code>Gage1 (mm)</code> ค่าในแถวคือฝนที่ตกในช่วงก่อนถึงเวลานั้น ถ้ามีคอลัมน์ฝนเดียวที่ชื่อไม่ตรงสถานีใด จะใช้กับทุกสถานี วิธีที่ง่ายที่สุดคือกด “ส่งออกฝนเป็น CSV” แล้วแก้ไฟล์นั้น',
      rainNone: (m) => `วิธีฝน ${m} ไม่ได้ใช้สถานีวัดฝน จึงนำเข้า CSV ไม่ได้`,
      rainSrcDss: 'จากไฟล์', rainSrcCsv: 'CSV',
      rainGage: (g, s, v, u) => `${g} · ${s} · ${v} ${u}`,
      rainWin: 'ตัวเลข = ฝนรวมในช่วงเวลาที่รัน',
      rainLoaded: (n, g, a, b) => `นำเข้า ${n} แถว ให้สถานี ${g} (${a} ถึง ${b})`,
      rainAllGages: (c) => `คอลัมน์ "${c}" ไม่ตรงชื่อสถานี จึงใช้กับทุกสถานี`,
      rainErrRows: 'ไฟล์ CSV ต้องมีหัวคอลัมน์และข้อมูลอย่างน้อย 2 แถว',
      rainErrDate: (r, s) => `แถว ${r}: อ่านวันเวลา "${s}" ไม่ได้`,
      rainErrOrder: (r) => `แถว ${r}: วันเวลาต้องเรียงจากเก่าไปใหม่และไม่ซ้ำ`,
      rainErrStep: (r) => `แถว ${r}: ช่วงเวลาไม่สม่ำเสมอ (ต้องเป็นจำนวนเท่าของช่วงที่สั้นที่สุด)`,
      rainErrCols: (want) => `หัวคอลัมน์ไม่ตรงชื่อสถานีฝน ต้องเป็น: ${want}`,
      rainErrScale: 'ตัวคูณฝนต้องเป็นตัวเลข 0 ขึ้นไป',
      rainNoData: 'ไม่มีข้อมูลฝนให้ส่งออก',
      obsTitle: 'น้ำท่าตรวจวัด', obsGage: 'สถานีวัดน้ำ', obsNone: '(ไม่เทียบ)',
      obsFrom: (g) => `${g} ใช้ข้อมูลจากสถานี`, obsFactor: 'ตัวคูณ', obsErrFactor: 'ตัวคูณต้องเป็นตัวเลข 0 ขึ้นไป', obsDerived: (g, k) => `${g} × ${k}`,
      obsImport: '⭱ นำเข้าน้ำท่า CSV', obsExport: '⭳ ส่งออกน้ำท่าเป็น CSV', obsClear: 'ลบน้ำท่าที่นำเข้า',
      obsNoRun: 'กดรันแบบจำลองก่อน',
      obsHint: 'เลือกสถานีวัดน้ำ (Flow gage) จากไฟล์ .gage หรือนำเข้า CSV: คอลัมน์แรกเป็นวันเวลา คอลัมน์ถัดไปเป็นน้ำท่า เช่น <code>Date Time,Q (m3/s)</code> หน่วย m3/s หรือ cfs ช่องว่างหรือค่าติดลบนับเป็นไม่มีข้อมูล ถ้ามีหลายคอลัมน์ ให้ตั้งหัวคอลัมน์เป็นชื่อ element นี้ เมื่อรันแล้วจะได้กราฟเทียบและค่า NSE, KGE, PBIAS · ไฟล์ที่ส่งออกมีน้ำท่าจากแบบจำลองและน้ำท่าตรวจวัด',
      obsErrCols: (n) => `ไม่พบคอลัมน์น้ำท่า ถ้ามีหลายคอลัมน์ ให้ตั้งหัวคอลัมน์เป็น ${n}`,
      obsLoaded: (n, c, a, b) => `นำเข้าน้ำท่า ${n} แถว จากคอลัมน์ "${c}" (${a} ถึง ${b}) กด “รันแบบจำลอง” เพื่อเทียบ`,
    },
    en: {
      darkMode: 'Dark mode',
      lede: 'Reads HEC-HMS project files (.hms, .basin, .met, .gage, .control, .run, .pdata and .dss) and computes runoff in the browser. Files are read on your computer and are only sent to a server when you sign in and press “Save online”. Pick a sample project (Vara1–8, KSM, castro, river_bend, tenk, tifton) from the menu below, or upload your own project folder or drag its files onto this page.',
      notice: '<b>Results are approximate, not HEC-HMS itself.</b> The engine is a JavaScript re-implementation of HEC-HMS 4.13 methods, checked to give the same results as HEC-HMS on every sample project. Methods it does not support are reported as errors. When RUN_*.results files are present, this page compares against HEC-HMS.',
      upFiles: '⭱ Upload files', upFilesTip: 'Choose .hms .basin .met .gage .control .run .pdata .dss .results files',
      upFolder: '⭱ Upload folder', upFolderTip: 'Choose a whole HEC-HMS project folder',
      run: '▶ Run model', reset: 'Reset to files',
      setupTitle: 'Run setup', start: 'Start date/time', end: 'End date/time',
      fitRain: 'Use full rainfall period', revertCtl: 'Reset control to file',
      ctlHint: 'Changes take effect when you press “Run model”. The .control file below reflects your edits.',
      dropHere: 'Drag HEC-HMS project files or a folder here',
      mapView: 'Map', mapHint: 'Click a subbasin or element to see its graph · drag to pan · wheel to zoom', mapNoCrs: 'This basin model has no coordinate system, so it cannot be placed on a map', mapBadCrs: (n) => `Coordinate system not supported yet: ${n}`, mapLoading: 'Loading the map…', mapFail: (m) => 'Could not load the map: ' + m, mapNoGeo: 'No basin .sqlite file, so only element locations are shown', mapDepth: (u) => `Runoff depth (${u})`, mapRunFirst: 'Press “Run model” to shade the subbasins by runoff depth', mapStreet: 'Streets', mapSat: 'Satellite', mapTopo: 'Topographic', mapNone: 'No basemap',
      netTitle: 'Basin network', netHint: 'Click an element to see its graph · wheel/drag to zoom and pan · double-click to zoom to an element',
      listView: 'List view', listHint: 'Type to search · filter by kind · sort · click or press ↑ ↓ to see the graph',
      listSearch: 'Search element name…', listKind: 'Filter by kind', listSort: 'Sort by', listAll: (n) => `All kinds (${n})`,
      sortOrder: 'Compute order', sortName: 'Name', sortPeak: 'Peak flow', sortArea: 'Drainage area', listWeir: 'Weir', listFiltered: (k) => `filter: ${k}`,
      cReset: '⟲ Full range', cResetTip: 'Show the whole run (or double-click the chart) · wheel = zoom · drag = pan',
      sortAsc: 'Ascending (A → Z · upstream → downstream). Press to reverse', sortDesc: 'Descending (Z → A · downstream → upstream). Press to reverse',
      listCount: (n, all, u) => `Showing ${n} of ${all} elements${u ? ` · numbers = peak flow (${u})` : ''}`, listNone: 'No element matches the search or filter',
      zIn: 'Zoom in', zOut: 'Zoom out', zSel: 'Zoom to selected element', zFit: 'Enlarge the network (charts stay visible)', zShrink: 'Restore the network to its normal size',
      tblTitle: 'Summary of all elements', filesTitle: 'Project files',
      filesHint: 'Dot on a tab = edited on this page · Download saves the edited file',
      copy: 'Copy', copied: 'Copied', pressCopy: 'Press Ctrl+C', download: 'Download this file',
      methodsTitle: 'Supported methods',
      methods: '<p><b>Precipitation · Specified Average / Weighted Gages</b>Reads gage rainfall (incremental or cumulative) from .dss at the Pathname in the .gage file and spreads it over each time step along the cumulative curve. Weighted Gages weight depth by Volume Weight and the pattern by Temporal Distribution Weight, with the HEC-1 scheme, indexing and depth override.</p><p><b>Precipitation · Frequency Based Hypothetical</b>Design storm from the depth–duration table (log-log), blocks placed alternately around the peak at the control time step. Re-sort and TP-40/TP-49 depth-area reduction supported.</p><p><b>Precipitation · SCS Storm / Hypothetical Storm</b>24-hour SCS Type I, Ia, II and III storms, with one depth for the basin or a depth per subbasin.</p><p><b>Precipitation · Gridded Precipitation</b>Reads rainfall grids (HRAP/SHG) from DSS 6 or 7 with a File-Specified grid-cell file; loss is computed per cell and Modified Clark per cell.</p><p><b>Evapotranspiration · Monthly Evaporation</b>Pan × monthly coefficient spread evenly over the month.</p><p><b>Loss · Initial+Constant / SCS Curve Number / Deficit Constant / Exponential / Green and Ampt / Smith Parlange / Soil Moisture Accounting</b>SMA works with Simple canopy and Simple surface, using the same sub-stepping as HEC-HMS.</p><p><b>Transform · User-Specified UH / SCS / Clark / Snyder / Modified Clark</b>Unit hydrographs are built the same way as HEC-HMS 4.13 (SCS with a spline, Snyder iterated into Clark Tc and R).</p><p><b>Baseflow · Recession / Bounded Recession / Monthly Constant / Linear Reservoir / Nonlinear Boussinesq</b>Linear Reservoir is fed by the SMA groundwater layers, or by the Baseflow Fraction of the loss with other loss methods.</p><p><b>Routing · Lag / Muskingum / Modified Puls / Muskingum-Cunge / Kinematic Wave / Straddle Stagger</b>Modified Puls uses the storage-outflow table split into subreaches.</p><p><b>Reservoir · Outflow Structures</b>Elevation-storage/area table with orifice, culvert (box, circular; FHWA/HY-8 method), head-discharge pump, ogee / broad-crested spillway and level dam top, with Specified Stage tailwater; Outflow Curve (Storage-Outflow, Elevation-Storage-Outflow, Elevation-Area-Outflow) and Specified Outflow. Rule-Based, evaporation, gates and dam break are not supported yet.</p><p><b>Source</b>Constant flow, a discharge gage, or zero, times the flow ratio.</p><p><b>Diversion · Inflow-Diversion Table / Constant / Specified</b>Diverts flow by table, a constant or a gage, limited by the maximum diversion flow and volume, and sends it to the target element.</p><p><b>DSS files</b>Reads DSS version 6 and 7: time series (including compressed), paired data and grids.</p>',
      errTitle: 'Cannot run', noHms: 'no .hms file', files: (n) => `${n} files`,
      noRunFile: '(no .run file)', custom: '(custom)',
      days: (d) => `${d} days`, hours: (h) => `${h} hours`, steps: (n) => `${n} time steps`,
      rainRange: (a, b) => `Rainfall data from ${a} to ${b}`,
      dt: (m) => m % 1440 === 0 ? `${m / 1440} day${m === 1440 ? '' : 's'}` : m % 60 === 0 ? `${m / 60} hour${m === 60 ? '' : 's'}` : `${m} min`,
      at: (s) => s,
      missingFiles: (list) => `Missing files for ${list}. Please upload them.`,
      gageErr: (g, e) => `Gage "${g}": ${e}`,
      ran: (n, e, ms) => `Done · ${n} time steps × ${e} element(s) · ${ms} ms`,
      runFail: 'Run failed', running: 'Running…',
      ready: 'Ready. Press “Run model” to compute.',
      pending: 'Inputs changed. Press “Run model” to recompute.',
      staleNote: 'Results below are from the previous run',
      emptyRun: 'No results yet. Press “▶ Run model” above to compute.',
      endBeforeStart: 'End time must be after start time',
      tooMany: (n) => `Too many time steps (${n})`,
      reading: 'Reading files…', readFail: 'Could not read files',
      noReadable: 'No readable HEC-HMS files (.hms .basin .met .gage .control .run .pdata .dss .results)',
      noBasin: 'No .basin file found', missingChip: (n) => `missing ${n}`, missingTip: 'Referenced by the project but not uploaded',
      kPeak: (n) => `Peak flow · ${n}`, kVol: (n) => `Runoff volume · ${n}`, kRain: 'Basin-average rainfall',
      kTime: (s) => `at ${s}`, kDepth: (d, u, a, au) => `Equals ${d} ${u} depth over ${a} ${au}`,
      kExcess: (e, l, u) => `Excess ${e} ${u} · loss ${l} ${u}`,
      kRef: (r) => `vs HEC-HMS · ${r}`,
      kRefLine: (p, u, t) => `HEC-HMS ${p} ${u} at ${t}`, edited: 'parameters edited',
      oldRain: (p, u) => `Rainfall in .results (${p} ${u}) differs from the current data; the results file may be from an older run`,
      noCompare: (r, a, b, i) => `Time window or interval differs from RUN_${r}.results (${a} to ${b}${i ? ', ' + i : ''}), so no comparison`,
      netUnit: (u) => `Numbers = peak flow (${u})`,
      kind: { Subbasin: 'Subbasin', Reach: 'Reach', Junction: 'Junction', Sink: 'Sink', Source: 'Source', Reservoir: 'Reservoir', Diversion: 'Diversion' },
      cMaxElev: (v, u) => `Max elevation ${v} ${u}`, cMaxStor: (v, u) => `Max storage ${v} ${u}`, cDivTo: (n) => `Diverts to ${n}`, cDivVol: (v, u) => `Diverted volume ${v} ${u}`,
      diverted: 'Diverted flow', structFlow: (s) => `Through ${s}`,
      cArea: (a, u) => `Drainage area ${a} ${u}`, cFrom: (l) => `Inflow from ${l}`, cTo: (n) => `Flows to ${n}`,
      cRain: (v, u) => `Rain ${v} ${u}`, cExcess: (v, u) => `Excess ${v} ${u}`,
      c0neg: 'Δt < 2KX (negative C0)', c2neg: 'Δt > 2K(1−x)',
      observed: (g) => `Observed (${g})`, cObs: (g) => `Observed gage ${g}`, cObsErr: (g, e) => `Observed gage ${g}: ${e}`,
      fitTitle: 'Fit to observed flow', fitHint: (n, g) => `Over the ${n} time steps where gage ${g} is above 0, as HEC-HMS computes it`, fitNone: (g) => `Gage ${g} has no data in the run window`,
      fObsPeak: 'Observed peak', fObsVol: 'Observed volume', fHms: (v) => `HEC-HMS ${v}`,
      outflow: 'Outflow', inflow: 'Inflow', baseflow: 'Baseflow', rain: 'Rainfall', excess: 'Excess rainfall',
      rainPer: (d, u) => `Rainfall per ${d} (${u})`, rainExcess: 'Rain / excess',
      params: 'Parameters', paramsOf: (n) => `Parameters · ${n}`, paramsHint: (f) => `Edits ${f}; press “Run model” to apply`,
      area: 'Area', noEdit: 'Editing this method is not supported on this page yet',
      noParams: (k) => `${k} has no parameters; it sums flow from upstream elements`,
      uhInfo: (n, d, u) => `UH "${n}" · ${d} duration · ${u}`, uhMissing: (n) => `UH "${n}" not found`,
      fileVal: (v) => `value in file: ${v}`,
      badRange: (k, a, b) => `${k} must be between ${a} and ${b}`,
      tRef: (r, e) => `Reference = RUN_${r}.results (HEC-HMS run at ${e})`,
      tNoRef: 'A RUN_*.results file with the same time window adds HEC-HMS comparison columns',
      thEl: 'Element', thKind: 'Type', thArea: (u) => `Area ${u}`, thPeak: (u) => `Peak ${u}`, thTime: 'Peak time',
      thVol: (u) => `Volume ${u}`, thDepth: (u) => `Depth ${u}`, thRef: 'HEC-HMS peak', thRefTime: 'Time', thErr: 'Difference',
      dssHead: (n) => `DSS 7 · ${n} records`, dssTs: 'time series', dssPat: 'pattern', dssVals: (n) => `${n} values`, dssSkip: (t) => `data type ${t} (not read)`,
      unreadable: (e) => 'Unreadable: ' + e,
      fDss: 'Binary file; showing the records that can be read', fEdited: 'Edited on this page', fAsLoaded: 'As loaded',
      resetDone: 'reset to files',
      loadingDefault: (n) => `Loading the ${n} project…`, projTip: 'Choose a sample project', uploaded: (n) => `${n} (uploaded)`,
      defaultFail: (e) => `Could not load the sample project (${e}). If you opened this page from disk, use Upload folder instead.`,
      loadFail: (n, s) => `Could not load ${n} (${s})`,
      project: 'Project',
      rainTitle: 'Rainfall', rainScale: 'Rainfall factor (%)',
      rainImport: '⭱ Import rainfall CSV', rainImportTip: 'Replace gage rainfall with data from a CSV file (the .dss file is not changed)',
      rainExport: '⭳ Export rainfall CSV', rainExportTip: 'Save the rainfall in the run window, edit it in Excel and import it back',
      rainClear: 'Use rainfall from files',
      rainFormat: 'CSV format: first column is the date/time (<code>2023-09-01 07:00</code> or <code>01/09/2023 07:00</code> day/month/year; Buddhist years are accepted), then one column of incremental rainfall per gage. Headers are the gage names from the .gage file, optionally with units such as <code>Gage1 (mm)</code>. Each value is the rain that fell in the interval ending at that time. A single rainfall column whose name matches no gage is used for every gage. The easiest start is “Export rainfall CSV” and editing that file.',
      rainNone: (m) => `Precipitation method ${m} does not use gages, so CSV rainfall cannot be imported`,
      rainSrcDss: 'from file', rainSrcCsv: 'CSV',
      rainGage: (g, s, v, u) => `${g} · ${s} · ${v} ${u}`,
      rainWin: 'Numbers = total rainfall in the run window',
      rainLoaded: (n, g, a, b) => `Imported ${n} rows for gage ${g} (${a} to ${b})`,
      rainAllGages: (c) => `Column "${c}" matches no gage, so it is used for every gage`,
      rainErrRows: 'The CSV needs a header row and at least 2 data rows',
      rainErrDate: (r, s) => `Row ${r}: cannot read date/time "${s}"`,
      rainErrOrder: (r) => `Row ${r}: times must increase with no duplicates`,
      rainErrStep: (r) => `Row ${r}: uneven time step (must be a multiple of the shortest step)`,
      rainErrCols: (want) => `Column headers match no rain gage. Expected: ${want}`,
      rainErrScale: 'Rainfall factor must be a number of 0 or more',
      rainNoData: 'No rainfall data to export',
      obsTitle: 'Observed flow', obsGage: 'Flow gage', obsNone: '(no comparison)',
      obsFrom: (g) => `${g} takes data from gage`, obsFactor: 'Factor', obsErrFactor: 'Factor must be a number of 0 or more', obsDerived: (g, k) => `${g} × ${k}`,
      obsImport: '⭱ Import flow CSV', obsExport: '⭳ Export flow CSV', obsClear: 'Remove imported flow',
      obsNoRun: 'Run the model first',
      obsHint: 'Pick a Flow gage from the .gage files, or import a CSV: date/time in the first column, then flow, e.g. <code>Date Time,Q (m3/s)</code>, in m3/s or cfs. Blank or negative values count as missing. With several columns, name the column after this element. After a run you get the comparison graph and NSE, KGE and PBIAS. The export holds simulated and observed flow.',
      obsErrCols: (n) => `No flow column found. With several columns, name the column ${n}`,
      obsLoaded: (n, c, a, b) => `Imported ${n} flow rows from column "${c}" (${a} to ${b}). Press “Run model” to compare.`,
    },
  };
  let LANG = store.get('hms-lang') === 'en' ? 'en' : 'th';
  const t = (k, ...a) => { const v = I18N[LANG][k]; return typeof v === 'function' ? v(...a) : v; };
  function applyStatic() {
    document.documentElement.lang = LANG;
    H.setLang(LANG);
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    syncNetMode();
    $('lang-th').setAttribute('aria-pressed', LANG === 'th');
    $('lang-en').setAttribute('aria-pressed', LANG === 'en');
  }
  function setLang(l) {
    LANG = l; store.set('hms-lang', l); applyStatic();
    if (P && S) { if (OUT && OUT.error) OUT.error = null; renderSetup(); renderAll(); renderStatus(); }
    if (HOOK.lang) HOOK.lang();
  }
  $('lang-th').addEventListener('click', () => setLang('th'));
  $('lang-en').addEventListener('click', () => setLang('en'));

  // ---------- theme ----------
  const isDark = () => { const d = document.documentElement.dataset.theme; return d ? d === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const syncTheme = () => $('theme').setAttribute('aria-checked', isDark());
  $('theme').addEventListener('click', () => { const next = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = next; store.set('hms-theme', next); syncTheme(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
  syncTheme();

  // ---------- project state ----------
  let P = null;        // loaded project
  let S = null;        // current scenario (selected models + editable basin/control blocks)
  let OUT = null;      // last run results
  let status = 'idle'; // idle | pending | ok | fail
  let runInfo = null, runError = null;
  let selected = null, curFile = null;
  // extension points for pages built on this one (iwasam.html → live.js); all optional
  // series(list, ctx) adds chart series · bands(name) → [[t0, t1]] shaded on the charts · afterRun() · reset() · lang()
  // drop(files) takes dropped files instead of loading a project · flowCols(name) → extra flow export columns
  const HOOK = {};

  function showError(msg) { const e = $('err'); if (!msg) { e.hidden = true; return; } e.innerHTML = `<span>✕</span><span><b>${esc(t('errTitle'))}</b> ${esc(msg)}</span>`; e.hidden = false; }

  function buildProject(files) {
    const texts = {}, dss = {}, dssNames = [], geo = {};
    for (const f of files) {
      if (f.buf && /\.sqlite$/i.test(f.name)) { geo[lc(f.name)] = f.buf; dssNames.push(f.name); } // basin geometry, not DSS
      else if (f.buf) { try { dss[lc(f.name)] = H.readDss(f.buf); } catch (e) { dss[lc(f.name)] = { error: e.message, records: [] }; } dssNames.push(f.name); }
      else texts[f.name] = f.text;
    }
    const find = (re) => Object.keys(texts).filter(n => re.test(n));
    const byLc = Object.fromEntries(Object.keys(texts).map(n => [lc(n), n]));
    const hmsName = find(/\.hms$/i)[0];
    const pr = hmsName ? H.readProject(texts[hmsName]) : { name: '', basins: {}, mets: {}, controls: {} };
    const addAll = (re, kind, target) => { for (const n of find(re)) { const b = H.parseHms(texts[n]).find(x => x.kind === kind); if (b && !Object.values(target).some(v => v && lc(base(v)) === lc(n))) target[b.name] = n; } };
    addAll(/\.basin$/i, 'Basin', pr.basins);
    addAll(/\.met$/i, 'Meteorology', pr.mets);
    addAll(/\.control$/i, 'Control', pr.controls);
    const fileOf = (f) => f ? byLc[lc(base(f))] : undefined;
    let runs = [];
    for (const n of find(/\.run$/i)) runs = runs.concat(H.readRuns(texts[n]));
    const results = {};
    for (const n of find(/\.results$/i)) { try { const r = H.readResults(texts[n]); if (r.run) results[r.run] = r; } catch (_) {} }
    return { name: pr.name || (hmsName ? hmsName.replace(/\.hms$/i, '') : ''), hmsName, texts, dss, dssNames, geo, pr, fileOf, runs, results };
  }
  const getDss = (f) => { if (!f || !P) return null; const d = P.dss[lc(base(f))]; return d && !d.error ? d : null; };

  // ---------- scenario ----------
  function pickRun(runName) {
    const r = P.runs.find(x => x.name === runName);
    const first = (o) => Object.keys(o)[0];
    setScenario(r ? r.basin : first(P.pr.basins), r ? r.met : first(P.pr.mets), r ? r.control : first(P.pr.controls), r ? r.name : null);
  }
  function setScenario(basinName, metName, controlName, runName) {
    const bf = P.fileOf(P.pr.basins[basinName]), mf = P.fileOf(P.pr.mets[metName]), cf = P.fileOf(P.pr.controls[controlName]);
    const missing = [];
    if (!bf) missing.push(`basin "${basinName || '?'}"`);
    if (!mf) missing.push(`met "${metName || '?'}"`);
    if (!cf) missing.push(`control "${controlName || '?'}"`);
    S = { runName, basinName, metName, controlName, basinFile: bf, metFile: mf, controlFile: cf, missing };
    if (bf) { S.blocks = H.parseHms(P.texts[bf]); S.original = JSON.stringify(S.blocks.map(b => b.props)); }
    if (cf) { S.ctlBlocks = H.parseHms(P.texts[cf]); S.ctlOriginal = JSON.stringify(S.ctlBlocks.map(b => b.props)); }
    OUT = null; runInfo = null; runError = null; selected = null;
    curFile = bf || P.hmsName || Object.keys(P.texts)[0];
    const b = curBasin();
    if (b) { const outs = b.elements.filter(e => !e.downstream); selected = (outs[outs.length - 1] || b.elements[0] || {}).name || null; }
    status = 'idle';
    showError(null);
    renderSetup(); renderAll(); renderStatus();
  }
  function curBasin() { try { return S && S.blocks ? H.readBasin(H.writeHms(S.blocks)) : null; } catch (_) { return null; } }
  function markChanged() { if (status !== 'pending') { status = 'pending'; renderStatus(); } renderKpis(); renderFile(); }

  function gageFiles() { return Object.keys(P.texts).filter(n => /\.gage$/i.test(n)); }
  function loadInputs(k = P.rainScale ?? 1) {
    const met = H.readMet(P.texts[S.metFile]);
    const gages = {}, pdata = {};
    for (const g of gageFiles()) Object.assign(gages, H.readGages(P.texts[g], getDss));
    // rainfall imported from CSV replaces the gage record; the factor scales every precip gage
    for (const [name, r] of Object.entries(P.rain || {})) gages[name] = { name, type: 'Precipitation', source: 'CSV', start: r.start, interval: r.interval, values: r.values.slice(), units: r.units, total: NaN };
    // observed flow imported from CSV (missing values stay NaN, as gaps in a DSS record)
    for (const [name, r] of Object.entries(P.flow || {})) gages[name] = { name, type: 'Flow', source: 'CSV', start: r.start, interval: r.interval, values: r.values.slice(), units: r.units };
    // a flow gage can take another gage's record × factor (P.derive, defaults from projects.json)
    const src = { ...gages };
    for (const [name, d] of Object.entries(P.derive || {})) {
      const g = src[d.from || name];
      if (g && g.values) gages[name] = { ...g, name, source: 'derived', values: g.values.map(v => v * d.factor) };
      else if (g) gages[name] = { name, type: 'Flow', error: g.error };
    }
    for (const g of Object.values(gages)) {
      if (!g.values || /^flow$/i.test(g.type)) continue;
      if (k !== 1) { g.values = g.values.map(v => v * k); g.total *= k; }
      if (isNaN(g.total)) g.total = g.values.reduce((a, v) => a + (v > 0 ? v : 0), 0);
    }
    for (const n of Object.keys(P.texts).filter(n => /\.pdata$/i.test(n))) Object.assign(pdata, H.readPairedData(P.texts[n], getDss));
    const grids = {}, cells = {};
    for (const n of Object.keys(P.texts).filter(n => /\.grid$/i.test(n))) Object.assign(grids, H.readGrids(P.texts[n]));
    for (const n of Object.keys(P.texts).filter(n => /^\s*GRIDCELL:/mi.test(P.texts[n]))) Object.assign(cells, H.readCells(P.texts[n]));
    return { met, gages, pdata, ext: { grids, cells, getDss } };
  }

  function runModel() {
    if (!S) return;
    const t0 = performance.now();
    try {
      if (S.missing.length) throw new Error(t('missingFiles', S.missing.join(', ')));
      const basin = H.readBasin(H.writeHms(S.blocks));
      const control = H.readControl(H.writeHms(S.ctlBlocks));
      const { met, gages, pdata, ext } = loadInputs();
      for (const sb of Object.values(met.subbasins)) for (const name of [sb.gage, ...(sb.weights || []).map(w => w.gage)]) { const g = gages[name]; if (g && g.error) throw new Error(t('gageErr', name, g.error)); }
      const out = H.run(basin, met, gages, control, pdata, ext);
      OUT = { ...out, basin, control, met, gages, pdata, u: basin.units, basinSnap: JSON.stringify(S.blocks.map(b => b.props)) };
      if (!selected || !basin.elements.find(e => e.name === selected)) selected = out.outlet;
      runInfo = { n: control.times.length, e: basin.elements.length, ms: Math.round(performance.now() - t0) };
      runError = null; status = 'ok';
      showError(null);
    } catch (e) {
      console.error(e);
      runError = e.message; status = 'fail';
      showError(e.message);
    }
    if (HOOK.afterRun) HOOK.afterRun();
    renderAll(); renderStatus();
  }
  function renderStatus() {
    const log = $('runlog'), btn = $('run');
    btn.classList.toggle('attn', status === 'pending' || status === 'idle');
    if (status === 'ok' && runInfo) log.innerHTML = `<span class="ok">✓ ${esc(t('ran', runInfo.n.toLocaleString(), runInfo.e, runInfo.ms))}</span>`;
    else if (status === 'fail') log.innerHTML = `<span class="bad">✕ ${esc(t('runFail'))}</span>`;
    else if (status === 'pending') log.innerHTML = `<span class="pend">● ${esc(t('pending'))}</span>`;
    else log.textContent = S ? t('ready') : '';
  }

  // ---------- formatting ----------
  const fN = (v, d = 1) => v == null || isNaN(v) ? '—' : v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  const fAuto = (v) => v == null || isNaN(v) ? '—' : Math.abs(v) >= 100 ? fN(v, 1) : Math.abs(v) >= 1 ? fN(v, 2) : fN(v, 3);
  const pct = (a, b) => (a - b) / b * 100;
  const sgn = (v) => isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(1) + '%';
  const toLocalInput = (ms) => new Date(ms).toISOString().slice(0, 16);
  const fromLocalInput = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : NaN; };

  function renderAll() { renderFilesList(); renderKpis(); renderNet(); renderSelected(); renderParams(); renderTable(); renderFile(); }

  // ---------- setup panel ----------
  const INTERVALS = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60, 120, 180, 240, 360, 480, 720, 1440];
  function opts(sel, list, cur, labelFn) { sel.innerHTML = list.map(v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(labelFn ? labelFn(v) : v)}</option>`).join(''); }
  function renderSetup() {
    renderProjects();
    $('eyebrow').textContent = `HEC-HMS 4.x · ${P.hmsName || t('noHms')} · ${t('files', Object.keys(P.texts).length + P.dssNames.length)}`;
    const runNames = P.runs.map(r => r.name);
    $('sel-run').innerHTML = (runNames.length ? '' : `<option value="">${esc(t('noRunFile'))}</option>`) + runNames.map(n => `<option${n === S.runName ? ' selected' : ''}>${esc(n)}</option>`).join('') + (runNames.length && !S.runName ? `<option selected value="">${esc(t('custom'))}</option>` : '');
    opts($('sel-basin'), Object.keys(P.pr.basins), S.basinName);
    opts($('sel-met'), Object.keys(P.pr.mets), S.metName);
    opts($('sel-control'), Object.keys(P.pr.controls), S.controlName);
    renderControlFields();
  }
  function renderControlFields() {
    renderRain();
    const p = S && S.ctlBlocks ? S.ctlBlocks[0].props : null;
    for (const id of ['c-start', 'c-end', 'c-dt', 'c-fit', 'c-revert']) $(id).disabled = !p;
    if (!p) { $('c-info').textContent = ''; $('s-hint').textContent = ''; return; }
    let c;
    try { c = H.readControl(H.writeHms(S.ctlBlocks)); } catch (e) { $('c-info').textContent = e.message; return; }
    const orig = JSON.parse(S.ctlOriginal)[0];
    $('c-start').value = toLocalInput(c.start);
    $('c-end').value = toLocalInput(c.end);
    const list = INTERVALS.includes(c.dtMin) ? INTERVALS : [...INTERVALS, c.dtMin].sort((a, b) => a - b);
    opts($('c-dt'), list.map(String), String(c.dtMin), (v) => t('dt', +v));
    $('c-start').classList.toggle('changed', p['Start Date'] !== orig['Start Date'] || p['Start Time'] !== orig['Start Time']);
    $('c-end').classList.toggle('changed', p['End Date'] !== orig['End Date'] || p['End Time'] !== orig['End Time']);
    $('c-dt').classList.toggle('changed', p['Time Interval'] !== orig['Time Interval']);
    const n = Math.floor((c.end - c.start) / (c.dtMin * 60000)) + 1, hrs = (c.end - c.start) / 3600000;
    $('c-info').textContent = `${hrs >= 48 ? t('days', (hrs / 24).toFixed(1)) : t('hours', hrs.toFixed(1))} · ${t('steps', n.toLocaleString())}`;
    const rng = rainRange();
    $('s-hint').textContent = rng ? t('rainRange', H.fmtDateTime(rng[0]), H.fmtDateTime(rng[1])) : '';
  }
  function rainRange() {
    try {
      const { met, gages } = loadInputs();
      let a = Infinity, b = -Infinity;
      for (const sb of Object.values(met.subbasins)) {
        for (const g of (sb.weights && sb.weights.length ? sb.weights.map(w => w.gage) : sb.gage ? [sb.gage] : Object.keys(sb.time))) { const G = gages[g]; if (!G || !G.values) continue; a = Math.min(a, G.start); b = Math.max(b, G.start + G.values.length * G.interval * 60000); }
      }
      return isFinite(a) ? [a, b] : null;
    } catch (_) { return null; }
  }
  function applyControl(start, end, dt) {
    if (isNaN(start) || isNaN(end)) return;
    if (end <= start) { $('c-end').setAttribute('aria-invalid', 'true'); $('runlog').innerHTML = `<span class="bad">${esc(t('endBeforeStart'))}</span>`; return; }
    const n = (end - start) / (dt * 60000);
    if (n > 200000) { $('runlog').innerHTML = `<span class="bad">${esc(t('tooMany', Math.round(n).toLocaleString()))}</span>`; return; }
    $('c-end').setAttribute('aria-invalid', 'false');
    H.setControl(S.ctlBlocks[0], start, end, dt);
    renderControlFields();
    markChanged();
  }
  const readFields = () => [fromLocalInput($('c-start').value), fromLocalInput($('c-end').value), +$('c-dt').value];
  for (const id of ['c-start', 'c-end', 'c-dt']) $(id).addEventListener('change', () => applyControl(...readFields()));
  $('c-fit').addEventListener('click', () => { const r = rainRange(); if (r) { const dt = +$('c-dt').value; applyControl(r[0], Math.max(r[1], r[0] + dt * 60000), dt); } });
  $('c-revert').addEventListener('click', () => { S.ctlBlocks = H.parseHms(P.texts[S.controlFile]); renderControlFields(); markChanged(); });
  $('sel-run').addEventListener('change', (e) => { if (e.target.value) pickRun(e.target.value); });
  const custom = () => setScenario($('sel-basin').value, $('sel-met').value, $('sel-control').value, null);
  for (const id of ['sel-basin', 'sel-met', 'sel-control']) $(id).addEventListener('change', custom);

  // ---------- rainfall import ----------
  function rainGages(met) {
    const s = new Set();
    for (const sb of Object.values(met.subbasins)) {
      if (met.method === 'Specified Average') { if (sb.gage) s.add(sb.gage); }
      else if (met.method === 'Gage Weights') for (const g of [...Object.keys(sb.depth), ...Object.keys(sb.time)]) s.add(g);
      else if (met.method === 'Weighted Gages') for (const w of sb.weights) s.add(w.gage);
    }
    return [...s];
  }
  const metricMet = (met) => /metric|si/i.test(met.header.props['Unit System'] || '');
  const ctlWindow = () => { try { const c = H.readControl(H.writeHms(S.ctlBlocks)); return [c.start, c.end]; } catch (_) { return null; } };
  function renderRain() {
    const box = $('rain-gages');
    const k = (P && P.rainScale) ?? 1;
    $('rain-scale').value = String(+(k * 100).toFixed(4));
    $('rain-scale').classList.toggle('changed', k !== 1);
    $('rain-clear').disabled = !P || (!Object.keys(P.rain || {}).length && (P.rainScale ?? 1) === 1);
    let inp = null;
    try { if (S && S.metFile) inp = loadInputs(); } catch (_) {}
    const names = inp ? rainGages(inp.met) : [];
    for (const id of ['rain-import', 'rain-export']) $(id).disabled = !names.length;
    if (!inp) { box.innerHTML = ''; $('rain-hint').textContent = ''; return; }
    if (!names.length) { box.innerHTML = ''; $('rain-hint').textContent = t('rainNone', inp.met.method || '?'); return; }
    const win = ctlWindow(), unit = metricMet(inp.met) ? 'mm' : 'in';
    $('rain-hint').textContent = t('rainWin');
    box.innerHTML = names.map(n => {
      const g = inp.gages[n], csv = !!(P.rain && P.rain[n]);
      let v = '—';
      if (g && g.values && win) {
        const f = /^mm$/i.test(g.units || '') && unit === 'in' ? 1 / 25.4 : /^in/i.test(g.units || '') && unit === 'mm' ? 25.4 : 1;
        let s = 0; g.values.forEach((x, i) => { const tEnd = g.start + (i + 1) * g.interval * 60000; if (tEnd > win[0] && tEnd <= win[1] && x > 0) s += x; });
        v = fAuto(s * f);
      }
      return `<span class="chip mono${csv ? ' csv' : ''}${g && g.error ? ' missing' : ''}">${esc(t('rainGage', n, csv ? t('rainSrcCsv') : t('rainSrcDss'), v, unit))}</span>`;
    }).join('');
  }
  // "2023-09-01 07:00", "01/09/2023 07:00" (d/m/y, or m/d/y when dayFirst is false), "01Sep2023 0700"; B.E. years accepted
  function parseWhen(s, dayFirst) {
    s = s.trim().replace(/^"|"$/g, '');
    const mk = (y, mo, d, h, mi) => { if (y > 2400) y -= 543; return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && h <= 24 && mi < 60 ? Date.UTC(y, mo - 1, d, h, mi) : NaN; };
    let m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[ T]+(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/.exec(s);
    if (m) return mk(+m[1], +m[2], +m[3], +(m[4] || 0), +(m[5] || 0));
    m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::\d{2})?)?$/.exec(s);
    if (m) return dayFirst ? mk(+m[3], +m[2], +m[1], +(m[4] || 0), +(m[5] || 0)) : mk(+m[3], +m[1], +m[2], +(m[4] || 0), +(m[5] || 0));
    m = /^(\d{1,2}\s*[A-Za-z]+\s*\d{4}),?\s+(\d{1,2}):?(\d{2})$/.exec(s);
    if (m) { try { return H.parseDateTime(m[1], `${m[2]}:${m[3]}`); } catch (_) { return NaN; } }
    return NaN;
  }
  // Time-series CSV: date/time column, then one value column per series; "Name (unit)" headers.
  // unitOf(text) maps a unit in brackets to HMS units (or null when it is not a unit).
  function readCsv(text, unitOf, defUnits) {
    const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 3) throw new Error(t('rainErrRows'));
    const sep = [',', ';', '\t'].map(c => [c, lines[0].split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const split = (l) => l.split(sep).map(c => c.trim().replace(/^"|"$/g, ''));
    const head = split(lines[0]).slice(1).map((h, j) => { const m = /^(.*?)\s*[\(\[]\s*([^\)\]]+?)\s*[\)\]]\s*$/.exec(h), un = m && unitOf(m[2]); return { name: (un ? m[1] : h).trim(), units: un || defUnits, j }; });
    const rows = lines.slice(1).map(split);
    // d/m/y unless some row only makes sense as m/d/y
    const dayFirst = !rows.some(r => { const m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{4}/.exec(r[0] || ''); return m && +m[2] > 12; });
    const times = rows.map((r, i) => { const v = parseWhen(r[0] || '', dayFirst); if (isNaN(v)) throw new Error(t('rainErrDate', i + 2, r[0] || '')); return v; });
    let dt = Infinity;
    for (let i = 1; i < times.length; i++) { const d = times[i] - times[i - 1]; if (d <= 0) throw new Error(t('rainErrOrder', i + 2)); dt = Math.min(dt, d); }
    for (let i = 1; i < times.length; i++) if ((times[i] - times[0]) % dt) throw new Error(t('rainErrStep', i + 2));
    const n = (times[times.length - 1] - times[0]) / dt + 1;
    // a value covers the interval ending at its time; rows left out of the file get `missing`
    const series = (c, missing, keep) => {
      const values = new Array(n).fill(missing);
      rows.forEach((r, i) => { const s = String(r[c.j + 1] ?? '').replace(/,/g, ''), v = s.trim() === '' ? NaN : +s; values[(times[i] - times[0]) / dt] = keep(v); });
      return { start: times[0] - dt, interval: dt / 60000, values, units: c.units };
    };
    return { head: head.filter(h => h.name), series, rows: rows.length, a: times[0], b: times[times.length - 1] };
  }
  const depthUnit = (s) => /^mm$/i.test(s) ? 'MM' : /^in(ch(es)?)?$/i.test(s) ? 'IN' : null;
  const flowUnit = (s) => /^(m3\/?s|m³\/?s|cms|cumecs?)$/i.test(s.replace(/\s/g, '')) ? 'M3/S' : /^cfs$/i.test(s.trim()) ? 'CFS' : null;
  function parseRainCsv(text, names, metric) {
    const c = readCsv(text, depthUnit, metric ? 'MM' : 'IN');
    let cols = c.head.filter(h => names.includes(h.name));
    let note = '';
    if (!cols.length) {
      if (c.head.length !== 1) throw new Error(t('rainErrCols', names.join(', ')));
      note = t('rainAllGages', c.head[0].name);
      cols = names.map(name => ({ ...c.head[0], name }));
    }
    const out = {};
    for (const h of cols) out[h.name] = c.series(h, 0, v => v > 0 ? v : 0);
    return { out, rows: c.rows, note, a: c.a, b: c.b };
  }
  async function importRain(file) {
    if (!file || !S) return;
    try {
      const { met } = loadInputs(), names = rainGages(met);
      const r = parseRainCsv(await file.text(), names, metricMet(met));
      P.rain = { ...(P.rain || {}), ...r.out };
      // move the run window onto the imported rain when they do not overlap
      const win = ctlWindow(), s0 = Object.values(r.out)[0].start;
      if (win && (r.b <= win[0] || s0 >= win[1])) applyControl(s0, r.b, +$('c-dt').value);
      showError(null);
      renderRain(); renderControlFields(); markChanged();
      $('runlog').innerHTML = `<span class="pend">● ${esc(t('rainLoaded', r.rows.toLocaleString(), Object.keys(r.out).join(', '), H.fmtDateTime(r.a), H.fmtDateTime(r.b)))}${r.note ? ' · ' + esc(r.note) : ''}</span>`;
    } catch (e) { showError(e.message); }
  }
  function exportRain() {
    const { met, gages } = loadInputs(1), names = rainGages(met).filter(n => gages[n] && gages[n].values);
    if (!names.length) { showError(t('rainNoData')); return; }
    const win = ctlWindow();
    const ends = new Map(); // end time -> {gage: raw value}
    for (const n of names) {
      const g = gages[n];
      g.values.forEach((v, i) => {
        const te = g.start + (i + 1) * g.interval * 60000;
        if (win && (te <= win[0] || te > win[1])) return;
        if (!ends.has(te)) ends.set(te, {});
        ends.get(te)[n] = v;
      });
    }
    if (!ends.size) { showError(t('rainNoData')); return; }
    const iso = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
    const unitOf = (g) => /^in/i.test(g.units || '') ? 'in' : /^mm$/i.test(g.units || '') ? 'mm' : metricMet(met) ? 'mm' : 'in';
    const cell = (s) => /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    let csv = ['Date Time', ...names.map(n => `${n} (${unitOf(gages[n])})`)].map(cell).join(',') + '\r\n';
    for (const te of [...ends.keys()].sort((a, b) => a - b)) csv += [iso(te), ...names.map(n => { const v = ends.get(te)[n]; return v == null ? '' : String(+v.toFixed(4)); })].join(',') + '\r\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `rain_${(S.metName || P.name || 'met').replace(/[^\w฀-๿-]+/g, '_')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('rain-import').addEventListener('click', () => $('rain-file').click());
  $('rain-file').addEventListener('change', (e) => { importRain(e.target.files[0]); e.target.value = ''; });
  $('rain-export').addEventListener('click', () => { try { exportRain(); } catch (e) { showError(e.message); } });
  $('rain-clear').addEventListener('click', () => { P.rain = {}; P.rainScale = 1; renderRain(); renderControlFields(); markChanged(); });
  $('rain-scale').addEventListener('change', (e) => {
    const v = parseFloat(e.target.value);
    if (e.target.value.trim() === '' || isNaN(v) || v < 0) { e.target.setAttribute('aria-invalid', 'true'); $('runlog').innerHTML = `<span class="bad">${esc(t('rainErrScale'))}</span>`; return; }
    e.target.setAttribute('aria-invalid', 'false');
    P.rainScale = v / 100;
    renderRain(); markChanged();
  });

  // ---------- file loading ----------
  function renderFilesList() {
    if (!P) return;
    const need = new Set();
    for (const g of gageFiles()) for (const b of H.parseHms(P.texts[g])) if (b.props['Filename']) need.add(base(b.props['Filename']));
    for (const n of Object.keys(P.texts).filter(n => /\.pdata$/i.test(n))) for (const b of H.parseHms(P.texts[n])) if (b.props['DSS File']) need.add(base(b.props['DSS File']));
    const have = new Set(P.dssNames.map(lc));
    const all = [...Object.keys(P.texts), ...P.dssNames];
    let h = all.map(n => `<span class="chip mono">${esc(n)}</span>`).join('');
    for (const n of need) if (!have.has(lc(n))) h += `<span class="chip mono missing" title="${esc(t('missingTip'))}">${esc(t('missingChip', n))}</span>`;
    $('filelist').innerHTML = h;
  }
  async function readFileList(list) {
    const files = [];
    for (const f of list) {
      const name = base(f.webkitRelativePath || f.name);
      if (/\.(dss|sqlite)$/i.test(name)) { if (f.size < 200 * 1024 * 1024) files.push({ name, buf: await f.arrayBuffer() }); }
      else if (TEXT_EXT.test(name)) files.push({ name, text: await f.text() });
      else if ((!/\.[^.]+$/.test(name) || /\.mod$/i.test(name)) && f.size < 20 * 1024 * 1024) { // grid-cell file
        const text = await f.text();
        if (/^\s*GRIDCELL:/mi.test(text)) files.push({ name, text });
      }
    }
    return files;
  }
  async function loadUploads(list) {
    if (!list || !list.length) return;
    $('runlog').textContent = t('reading');
    const csv = list.find(f => /\.(csv|txt)$/i.test(f.name));
    if (csv && S && !list.some(f => TEXT_EXT.test(f.name) || /\.dss$/i.test(f.name))) { importRain(csv); return; }
    try {
      const files = await readFileList(list);
      if (!files.length) throw new Error(t('noReadable'));
      // a new .hms/.basin starts a new project; other files are added to the current one
      const fresh = files.some(f => /\.(hms|basin)$/i.test(f.name)) || !P;
      const merged = fresh ? files : [...Object.entries(P.texts).map(([name, text]) => ({ name, text })), ...P.dssNames.map(n => ({ name: n, buf: P.dssBufs[lc(n)] })), ...files];
      openProject(merged);
    } catch (e) { showError(e.message); $('runlog').innerHTML = `<span class="bad">✕ ${esc(t('readFail'))}</span>`; }
  }
  function openProject(files, derive) {
    const byName = new Map(); for (const f of files) byName.set(lc(f.name), f); // later files replace earlier ones
    const list = [...byName.values()];
    P = buildProject(list); CZ = null;
    P.dssBufs = Object.fromEntries(list.filter(f => f.buf).map(f => [lc(f.name), f.buf]));
    P.deriveDefault = derive || {};
    P.derive = JSON.parse(JSON.stringify(P.deriveDefault));
    if (!Object.keys(P.pr.basins).length) { showError(t('noBasin')); return; }
    const complete = (r) => P.fileOf(P.pr.basins[r.basin]) && P.fileOf(P.pr.mets[r.met]) && P.fileOf(P.pr.controls[r.control]);
    const r = P.runs.find(complete) || P.runs[0];
    pickRun(r ? r.name : null);
  }
  $('up-files').addEventListener('click', () => $('in-files').click());
  $('up-folder').addEventListener('click', () => $('in-folder').click());
  $('in-files').addEventListener('change', (e) => { loadUploads([...e.target.files]); e.target.value = ''; });
  $('in-folder').addEventListener('change', (e) => { loadUploads([...e.target.files]); e.target.value = ''; });
  async function entriesToFiles(items) {
    const out = [];
    const walk = async (entry) => {
      if (entry.isFile) out.push(await new Promise((res, rej) => entry.file(res, rej)));
      else if (entry.isDirectory) {
        const r = entry.createReader();
        let batch;
        do { batch = await new Promise((res, rej) => r.readEntries(res, rej)); for (const e of batch) await walk(e); } while (batch.length);
      }
    };
    for (const it of items) { const e = it.webkitGetAsEntry && it.webkitGetAsEntry(); if (e) await walk(e); else if (it.getAsFile()) out.push(it.getAsFile()); }
    return out;
  }
  const drop = $('drop');
  document.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) drop.classList.remove('over'); });
  document.addEventListener('drop', async (e) => {
    e.preventDefault(); drop.classList.remove('over');
    const items = [...(e.dataTransfer.items || [])].filter(i => i.kind === 'file');
    const files = items.length ? await entriesToFiles(items) : [...e.dataTransfer.files];
    if (HOOK.drop) HOOK.drop(files); else loadUploads(files);
  });

  // ---------- reference results (RUN_*.results) ----------
  function refFor() {
    if (!OUT || !S.runName || !P.results[S.runName]) return null;
    const r = P.results[S.runName], c = OUT.control;
    const match = r.start === c.start && r.end === c.end && (!r.interval || r.interval === c.dtMin);
    return { r, match, edited: OUT.basinSnap !== S.original };
  }

  // ---------- KPIs ----------
  function renderKpis() {
    const box = $('kpis');
    box.classList.toggle('stale', !!OUT && status === 'pending');
    if (!OUT) { box.innerHTML = S ? `<div class="empty">${esc(t('emptyRun'))}</div>` : ''; return; }
    const u = OUT.u, o = OUT.results[OUT.outlet];
    const subs = Object.values(OUT.results).filter(r => r.kind === 'Subbasin');
    const areaSub = subs.reduce((a, r) => a + r.area, 0);
    const P_ = subs.reduce((a, r) => a + r.totals.precip * r.area, 0) / (areaSub || 1);
    const E_ = subs.reduce((a, r) => a + r.totals.excess * r.area, 0) / (areaSub || 1);
    let h = `
      <div class="kpi"><span class="eyebrow">${esc(t('kPeak', OUT.outlet))}</span><span class="v num">${fAuto(o.stats.peak)}<small>${u.flow}</small></span><span class="s">${esc(t('kTime', H.fmtDateTime(o.stats.peakTime)))}</span></div>
      <div class="kpi"><span class="eyebrow">${esc(t('kVol', OUT.outlet))}</span><span class="v num">${fAuto(o.stats.vol)}<small>${u.vol}</small></span><span class="s">${esc(t('kDepth', fAuto(o.stats.depth), u.depth, fAuto(o.area), u.area))}</span></div>
      <div class="kpi"><span class="eyebrow">${esc(t('kRain'))}</span><span class="v num">${fAuto(P_)}<small>${u.depth}</small></span><span class="s">${esc(t('kExcess', fAuto(E_), fAuto(P_ - E_), u.depth))}</span></div>`;
    const ref = refFor();
    if (ref) {
      const rr = ref.r.elements[OUT.outlet];
      if (ref.match && rr) {
        const e = pct(o.stats.peak, rr.peak);
        const rainDiff = Math.abs(rr.precip - (o.totals ? o.totals.precip : P_)) > 0.01 * (rr.precip || 1);
        h += `<div class="kpi"><span class="eyebrow">${esc(t('kRef', S.runName))}</span><span class="v num">${sgn(e)}<small>peak</small></span><span class="s">${esc(t('kRefLine', fAuto(rr.peak), u.flow, rr.peakTime ? H.fmtTime(rr.peakTime) : '—'))}${ref.edited ? ` · <b class="up">${esc(t('edited'))}</b>` : ''}${rainDiff ? ` · <b class="up">${esc(t('oldRain', fAuto(rr.precip), u.depth))}</b>` : ''}</span></div>`;
      } else {
        h += `<div class="kpi"><span class="eyebrow">${esc(t('kRef', S.runName))}</span><span class="v num">—</span><span class="s">${esc(t('noCompare', S.runName, ref.r.start ? H.fmtDateTime(ref.r.start) : '?', ref.r.end ? H.fmtDateTime(ref.r.end) : '?', ref.r.interval ? t('dt', ref.r.interval) : ''))}</span></div>`;
      }
    }
    if (status === 'pending') h += `<div class="empty" style="opacity:1">${esc(t('staleNote'))} · ${esc(t('pending'))}</div>`;
    box.innerHTML = h;
  }

  // ---------- network ----------
  // view = zoom k plus the layout point at the box centre, as a fraction of the box, so it survives re-layout on resize
  const NV = { k: 1, cx: 0.5, cy: 0.5, W: 400, H: 300, pos: {}, key: '' };
  function renderNet() {
    const svg = $('net'), b = curBasin();
    renderList();
    if (!b) { svg.innerHTML = ''; NV.els = null; $('z-lvl').textContent = ''; return; }
    const els = b.elements, R = OUT ? OUT.results : null;
    const box = $('net-box'), W = box.clientWidth || 400, Hh = box.clientHeight || 300, pad = 60;
    const key = els.map(e => e.name + '@' + e.x + ',' + e.y).join('|');
    if (key !== NV.key) Object.assign(NV, { k: 1, cx: 0.5, cy: 0.5, key });
    const pos = {};
    if (els.every(e => !isNaN(e.x)) && els.length > 1) {
      const xs = els.map(e => e.x), ys = els.map(e => e.y);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const s = Math.min((W - 2 * pad) / ((x1 - x0) || 1), (Hh - 2 * pad) / ((y1 - y0) || 1));
      const ox = (W - (x1 - x0) * s) / 2, oy = (Hh - (y1 - y0) * s) / 2;
      for (const e of els) pos[e.name] = [ox + (e.x - x0) * s, oy + (y1 - e.y) * s]; // HMS canvas Y points north
    } else els.forEach((e, i) => { pos[e.name] = [W / 2, els.length === 1 ? Hh / 2 : pad + i * (Hh - 2 * pad) / (els.length - 1)]; });
    $('leg-res').hidden = !els.some(e => e.kind === 'Reservoir');
    $('leg-div').hidden = !els.some(e => e.kind === 'Diversion');
    Object.assign(NV, { W, H: Hh, pos, els, R });
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
    applyView();
    $('net-unit').textContent = OUT ? t('netUnit', OUT.u.flow) : '';
    if (NM.on) renderMap();
  }
  // semantic zoom: element positions spread with the zoom, shapes and labels keep their size
  function applyView() {
    if (!NV.els) return;
    const tx = NV.W / 2 - NV.k * NV.cx * NV.W, ty = NV.H / 2 - NV.k * NV.cy * NV.H;
    const { els, R } = NV, pos = {};
    for (const e of els) { const q = NV.pos[e.name]; pos[e.name] = [+(tx + NV.k * q[0]).toFixed(1), +(ty + NV.k * q[1]).toFixed(1)]; }
    let s = '';
    for (const e of els) if (e.downstream && pos[e.downstream]) { const [x1, y1] = pos[e.name], [x2, y2] = pos[e.downstream]; s += `<path class="link" d="M${x1},${y1} L${x2},${y2}"/>`; }
    for (const e of els) if (e.divertTo && pos[e.divertTo]) { const [x1, y1] = pos[e.name], [x2, y2] = pos[e.divertTo]; s += `<path class="link div" d="M${x1},${y1} L${x2},${y2}"/>`; }
    for (const e of els) {
      const [x, y] = pos[e.name];
      const sel = e.name === selected ? ' sel' : '';
      const pk = R && R[e.name] ? fAuto(R[e.name].stats.peak) : '';
      let shape, text;
      if (e.kind === 'Subbasin') { shape = `<rect class="shape" x="${x - 52}" y="${y - 22}" width="104" height="44" rx="6"/>`; text = `<text class="lbl" x="${x}" y="${pk ? y - 3 : y + 4}" text-anchor="middle">${esc(e.name)}</text><text class="pk" x="${x}" y="${y + 13}" text-anchor="middle">${pk}</text>`; }
      else if (e.kind === 'Reach') { shape = `<rect class="shape" x="${x - 40}" y="${y - 13}" width="80" height="26" rx="13"/>`; text = `<text class="lbl" x="${x}" y="${y + 4}" text-anchor="middle">${esc(e.name)}</text><text class="pk" x="${x + 46}" y="${y + 4}">${pk}</text>`; }
      else if (e.kind === 'Reservoir') { shape = `<path class="shape" d="M${x - 18},${y - 14} L${x + 18},${y - 14} L${x},${y + 16} Z"/>`; text = `<text class="lbl" x="${x}" y="${y + 32}" text-anchor="middle">${esc(e.name)}</text><text class="pk" x="${x}" y="${y + 46}" text-anchor="middle">${pk}</text>`; }
      else if (e.kind === 'Diversion') { shape = `<path class="shape" d="M${x},${y - 16} L${x + 16},${y} L${x},${y + 16} L${x - 16},${y} Z"/>`; text = `<text class="lbl" x="${x}" y="${y + 32}" text-anchor="middle">${esc(e.name)}</text><text class="pk" x="${x}" y="${y + 46}" text-anchor="middle">${pk}</text>`; }
      else { shape = `<circle class="shape" cx="${x}" cy="${y}" r="14"/>`; text = `<text class="lbl" x="${x}" y="${y + 32}" text-anchor="middle">${esc(e.name)}</text><text class="pk" x="${x}" y="${y + 46}" text-anchor="middle">${pk}</text>`; }
      s += `<g class="node${sel}" data-name="${esc(e.name)}" tabindex="0" role="button" aria-label="${esc(e.name)}">${shape}${text}</g>`;
    }
    $('net').innerHTML = s;
    $('z-lvl').textContent = Math.round(NV.k * 100) + '%';
  }
  // zoom by factor f keeping screen point (mx, my) fixed
  function zoomAt(f, mx = NV.W / 2, my = NV.H / 2) {
    const k = Math.min(20, Math.max(0.25, NV.k * f));
    const tx = NV.W / 2 - NV.k * NV.cx * NV.W, ty = NV.H / 2 - NV.k * NV.cy * NV.H;
    const px = (mx - tx) / NV.k, py = (my - ty) / NV.k;
    const ntx = mx - k * px, nty = my - k * py;
    Object.assign(NV, { k, cx: (NV.W / 2 - ntx) / (k * NV.W), cy: (NV.H / 2 - nty) / (k * NV.H) });
    applyView();
  }
  function panBy(dx, dy) { NV.cx -= dx / (NV.k * NV.W); NV.cy -= dy / (NV.k * NV.H); applyView(); }
  function zoomTo(name) {
    const p = NV.pos[name]; if (!p) return;
    Object.assign(NV, { k: Math.max(NV.k, 3), cx: p[0] / NV.W, cy: p[1] / NV.H });
    applyView();
  }
  function svgPt(ev) { const r = $('net').getBoundingClientRect(); return [(ev.clientX - r.left) * NV.W / (r.width || 1), (ev.clientY - r.top) * NV.H / (r.height || 1)]; }
  $('net').addEventListener('wheel', (ev) => { ev.preventDefault(); const [x, y] = svgPt(ev); zoomAt(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)), x, y); }, { passive: false });
  const ptrs = new Map(); let dragMoved = false, pinch = null;
  $('net').addEventListener('pointerdown', (ev) => {
    if (ev.button) return;
    ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (ptrs.size === 1) dragMoved = false;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  });
  $('net').addEventListener('pointermove', (ev) => {
    const prev = ptrs.get(ev.pointerId); if (!prev) return;
    const svg = $('net'), r = svg.getBoundingClientRect(), sx = NV.W / (r.width || 1);
    ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomAt(d / pinch, ((a[0] + b[0]) / 2 - r.left) * sx, ((a[1] + b[1]) / 2 - r.top) * sx);
      pinch = d; dragMoved = true; return;
    }
    const dx = ev.clientX - prev[0], dy = ev.clientY - prev[1];
    if (!dragMoved && Math.hypot(ev.clientX - prev[0], ev.clientY - prev[1]) < 3) { ptrs.set(ev.pointerId, prev); return; }
    if (!dragMoved) { dragMoved = true; svg.classList.add('drag'); try { svg.setPointerCapture(ev.pointerId); } catch (_) {} }
    panBy(dx * sx, dy * sx);
  });
  const ptrEnd = (ev) => { ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) $('net').classList.remove('drag'); };
  $('net').addEventListener('pointerup', ptrEnd);
  $('net').addEventListener('pointercancel', ptrEnd);
  $('net').addEventListener('dblclick', (ev) => { const g = ev.target.closest('.node'); if (g) zoomTo(g.dataset.name); else { const [x, y] = svgPt(ev); zoomAt(2, x, y); } });
  $('z-in').addEventListener('click', () => zoomAt(1.5));
  $('z-out').addEventListener('click', () => zoomAt(1 / 1.5));
  // ⤢ enlarges the network panel (charts stay beside it, or below on narrow screens); pressing again restores it
  $('z-fit').addEventListener('click', () => {
    const big = document.querySelector('.main').classList.toggle('net-big'), b = $('z-fit');
    b.setAttribute('aria-pressed', big); b.textContent = big ? '⤡' : '⤢';
    b.dataset.i18nTitle = big ? 'zShrink' : 'zFit'; b.title = t(b.dataset.i18nTitle);
    Object.assign(NV, { k: 1, cx: 0.5, cy: 0.5 });
    requestAnimationFrame(() => { renderNet(); drawCharts(); if (big) $('net-box').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  });
  $('z-sel').addEventListener('click', () => { if (selected) zoomTo(selected); });
  let netRz = 0;
  if (window.ResizeObserver) new ResizeObserver(() => { cancelAnimationFrame(netRz); netRz = requestAnimationFrame(renderNet); }).observe($('net-box'));
  $('net').addEventListener('click', (ev) => { if (dragMoved) { dragMoved = false; return; } const g = ev.target.closest('.node'); if (g) select(g.dataset.name); });
  $('net').addEventListener('keydown', (ev) => { const g = ev.target.closest('.node'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); select(g.dataset.name); } });
  function select(name) { selected = name; renderNet(); renderSelected(); renderParams(); renderTable(); if (NM.on) mapFocus(name); }

  // ---------- network · map view ----------
  // Subbasin polygons and reach lines from the basin's .sqlite (as HEC-HMS keeps them), element
  // locations from the .basin canvas coordinates, all reprojected from the basin's coordinate
  // system onto a web basemap (Leaflet, loaded on first use). After a run, subbasins are shaded
  // by runoff depth (one-hue blue ramp) and reach lines are drawn wider for larger peaks.
  const NM = { on: store.get('hms-netview') === 'map', map: null, key: '', layers: {}, base: store.get('hms-basemap') || 'street', loading: null };
  const DEPTH_RAMP = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];
  const geoCache = new Map();
  function geoOf(name) {
    const buf = P && P.geo[lc(base(name))];
    if (!buf) return null;
    if (!geoCache.has(buf)) geoCache.set(buf, window.HmsGis.readBasinGeometry(new Uint8Array(buf)));
    return geoCache.get(buf);
  }
  function ensureLeaflet() {
    if (window.L) return Promise.resolve();
    if (NM.loading) return NM.loading;
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    NM.loading = new Promise((ok, fail) => {
      const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      s.onload = ok; s.onerror = () => { NM.loading = null; fail(new Error('leaflet.js')); }; document.head.appendChild(s);
    });
    return NM.loading;
  }
  const BASEMAPS = {
    street: () => L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }),
    sat: () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri, Maxar, Earthstar Geographics' }),
    topo: () => L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; OpenStreetMap, SRTM · OpenTopoMap' }),
    none: () => null,
  };
  const mapMsg = (m) => { const e = $('map-msg'); e.textContent = m || ''; e.hidden = !m; };
  // the basin's geometry in lon/lat: { proj, polys: {name: [[lat,lon]…]…}, lines, points }
  function basinGeo() {
    const blocks = S && S.blocks; if (!blocks) return null;
    const sp = blocks.find(b => b.kind === 'Basin Spatial Properties'), wkt = sp && sp.props['Coordinate System'];
    if (!wkt) return { error: t('mapNoCrs') };
    const proj = window.HmsGis.projection(wkt);
    if (!proj) return { error: t('mapBadCrs', (/^\s*PROJCS\["([^"]+)"/.exec(wkt) || [])[1] || '?') };
    const ll = ([x, y]) => { const [lon, lat] = proj.inverse(x, y); return [lat, lon]; };
    const els = H.readBasin(H.writeHms(blocks)).elements;
    const file = (els.map(e => e.block.props['File']).find(f => /\.sqlite$/i.test(f || '')) || (S.basinFile || '').replace(/\.basin$/i, '.sqlite'));
    let g = null;
    try { g = geoOf(file); } catch (_) { g = null; }
    const polys = {}, lines = {};
    if (g) {
      for (const f of [...(g.subbasin2d || []), ...(g.subbasin || []), ...(g.reservoir2d || [])]) if (f.geom.polygons.length && f.name) polys[f.name] = f.geom.polygons.map(p => p.map(r => r.map(ll)));
      for (const f of [...(g.reach2d || []), ...(g.reach || [])]) if (f.geom.lines.length && f.name) lines[f.name] = f.geom.lines.map(l => l.map(ll));
    }
    const points = {};
    for (const e of els) {
      const p = e.block.props;
      if (!isNaN(e.x)) points[e.name] = ll([e.x, e.y]);
      if (e.kind === 'Reach' && !lines[e.name] && p['From Canvas X'] && !isNaN(e.x)) lines[e.name] = [[ll([+p['From Canvas X'], +p['From Canvas Y']]), ll([e.x, e.y])]];
    }
    return { els, polys, lines, points, hasGeo: !!g, key: (S.basinFile || '') + '|' + file + '|' + els.length };
  }
  async function renderMap() {
    if (!NM.on || !S) return;
    const G = basinGeo();
    if (!G) return;
    if (G.error) { mapMsg(G.error); if (NM.map) { NM.map.remove(); NM.map = null; NM.key = ''; } return; }
    try { mapMsg(window.L ? '' : t('mapLoading')); await ensureLeaflet(); } catch (e) { mapMsg(t('mapFail', e.message)); return; }
    if (!NM.on) return;
    if (!NM.map) {
      NM.map = L.map('map', { zoomControl: true, attributionControl: true, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 120 });
      NM.map.attributionControl.setPrefix(false);
      NM.map.setView([0, 0], 2);
      const ctl = L.control({ position: 'bottomleft' });
      ctl.onAdd = () => { const d = L.DomUtil.create('div', 'map-base'); L.DomEvent.disableClickPropagation(d); return d; };
      ctl.addTo(NM.map);
      NM.key = '';
    }
    setBasemap(NM.base);
    if (G.key !== NM.key) buildMapLayers(G);
    styleMap();
    mapMsg(G.hasGeo ? '' : t('mapNoGeo'));
    setTimeout(() => { if (!NM.map) return; NM.map.invalidateSize(); if (NM.fit) { NM.map.fitBounds(NM.fit, { padding: [16, 16] }); NM.fit = null; } }, 0);
  }
  function setBasemap(k) {
    NM.base = BASEMAPS[k] ? k : 'street'; store.set('hms-basemap', NM.base);
    if (NM.tiles) { NM.map.removeLayer(NM.tiles); NM.tiles = null; }
    const l = BASEMAPS[NM.base](); if (l) { NM.tiles = l.addTo(NM.map); l.bringToBack(); }
    const box = document.querySelector('.map-base');
    if (box) box.innerHTML = ['street', 'sat', 'topo', 'none'].map(b => `<button type="button" data-base="${b}" aria-pressed="${b === NM.base}">${esc(t({ street: 'mapStreet', sat: 'mapSat', topo: 'mapTopo', none: 'mapNone' }[b]))}</button>`).join('');
    $('map').classList.toggle('no-base', NM.base === 'none');
  }
  function buildMapLayers(G) {
    for (const l of Object.values(NM.layers)) NM.map.removeLayer(l);
    NM.layers = {}; NM.key = G.key; NM.G = G;
    const all = [];
    const click = (name) => (ev) => { L.DomEvent.stopPropagation(ev); select(name); };
    for (const e of G.els) {
      let lyr = null;
      if (e.kind === 'Subbasin' && G.polys[e.name]) lyr = L.polygon(G.polys[e.name], { weight: 1, fillOpacity: 0.55 });
      else if (G.polys[e.name]) lyr = L.polygon(G.polys[e.name], { weight: 1, fillOpacity: 0.4 });
      else if (e.kind === 'Reach' && G.lines[e.name]) lyr = L.polyline(G.lines[e.name], { weight: 3 });
      else if (G.points[e.name]) lyr = L.circleMarker(G.points[e.name], { radius: e.kind === 'Subbasin' ? 6 : 5, weight: 2, fillOpacity: 1 });
      if (!lyr) continue;
      lyr.on('click', click(e.name));
      lyr.bindTooltip('', { sticky: true, direction: 'top', className: 'map-tip' });
      NM.layers[e.name] = lyr.addTo(NM.map);
      all.push(lyr);
    }
    // non-subbasin points on top of the polygons and lines
    NM.fit = all.length ? L.featureGroup(all).getBounds() : null;
  }
  function styleMap() {
    if (!NM.map || !NM.G) return;
    const R = OUT && OUT.basinSnap === JSON.stringify(S.blocks.map(b => b.props)) ? OUT.results : (OUT ? OUT.results : null), u = OUT ? OUT.u : null;
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink').trim(), accent = css.getPropertyValue('--accent').trim(), surf = css.getPropertyValue('--surface').trim(), line = css.getPropertyValue('--ink-2').trim();
    // runoff depth classes: quantile breaks over the subbasins of this run
    const depths = R ? NM.G.els.filter(e => e.kind === 'Subbasin' && R[e.name]).map(e => R[e.name].stats.depth).filter(v => v >= 0).sort((a, b) => a - b) : [];
    const breaks = depths.length ? [1, 2, 3, 4].map(k => depths[Math.min(depths.length - 1, Math.floor(k * depths.length / 5))]) : [];
    const cls = (v) => { let k = 0; while (k < breaks.length && v > breaks[k]) k++; return k; };
    const peaks = R ? NM.G.els.filter(e => e.kind === 'Reach' && R[e.name]).map(e => R[e.name].stats.peak) : [], pMax = Math.max(1e-9, ...peaks);
    for (const e of NM.G.els) {
      const l = NM.layers[e.name]; if (!l) continue;
      const r = R && R[e.name], sel = e.name === selected;
      if (l instanceof L.Polygon) {
        const fill = r && depths.length ? DEPTH_RAMP[cls(r.stats.depth)] : surf;
        l.setStyle({ color: sel ? accent : line, weight: sel ? 3 : 1, fillColor: fill, fillOpacity: r ? 0.7 : 0.35 });
        if (sel) l.bringToFront();
      } else if (l instanceof L.CircleMarker) {
        l.setStyle({ color: sel ? accent : surf, fillColor: sel ? accent : ink, weight: 2, radius: sel ? 8 : 5 });
      } else {
        const w = r ? 2 + 6 * Math.sqrt(Math.max(0, r.stats.peak) / pMax) : 3;
        l.setStyle({ color: sel ? accent : '#1757ac', weight: sel ? w + 2 : w, opacity: 0.9 });
      }
      const k = (t('kind') || {})[e.kind] || e.kind;
      let tip = `<b>${esc(e.name)}</b> · ${esc(k)}`;
      if (r) { tip += `<br>${esc(t('thPeak', u.flow))} ${fAuto(r.stats.peak)}`; if (e.kind === 'Subbasin' && r.stats.depth != null) tip += `<br>${esc(t('mapDepth', u.depth))} ${fAuto(r.stats.depth)}`; }
      l.setTooltipContent(tip);
    }
    for (const e of NM.G.els) { const l = NM.layers[e.name]; if (l instanceof L.Polyline && !(l instanceof L.Polygon)) l.bringToFront(); }
    for (const e of NM.G.els) { const l = NM.layers[e.name]; if (l instanceof L.CircleMarker) l.bringToFront(); }
    // legend
    let h = '';
    if (depths.length) {
      const f = (v) => fAuto(v), edges = [depths[0], ...breaks, depths[depths.length - 1]];
      h = `<span class="map-leg-t">${esc(t('mapDepth', u.depth))}</span>` + DEPTH_RAMP.map((c, i) => `<span class="map-leg-i"><span class="swatch" style="background:${c}"></span>${f(edges[i])}–${f(edges[i + 1])}</span>`).join('');
    } else if (NM.G.els.some(e => e.kind === 'Subbasin' && NM.layers[e.name] instanceof L.Polygon)) h = `<span class="hint">${esc(t('mapRunFirst'))}</span>`;
    $('map-legend').innerHTML = h;
  }
  function mapFocus(name) {
    if (!NM.map) return;
    styleMap();
    const l = NM.layers[name]; if (!l) return;
    const b = l.getBounds ? l.getBounds() : L.latLngBounds([l.getLatLng(), l.getLatLng()]);
    if (!NM.map.getBounds().contains(b)) { if (l.getBounds) NM.map.fitBounds(b, { maxZoom: NM.map.getZoom(), padding: [24, 24] }); else NM.map.panTo(l.getLatLng()); }
  }
  $('map-wrap').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-base]'); if (b) setBasemap(b.dataset.base); });
  $('net-map').addEventListener('click', () => {
    NM.on = !NM.on; if (NM.on) NL.list = false;
    store.set('hms-netview', NM.on ? 'map' : 'net'); syncNetMode();
    if (NM.on) renderMap();
  });

  // ---------- network · list view ----------
  // the switch in the panel head swaps the diagram for a searchable, filterable, sortable list; picking a row shows its graph
  const NL = { list: store.get('hms-netview') === 'list', q: '', kind: '', sort: store.get('hms-nlsort') || 'order', desc: store.get('hms-nldir') === 'desc', optKey: '' };
  const WEIR = '@weir', isWeir = (e) => /weir|ฝาย/i.test(e.name); // weirs are usually Junctions named Weir_*
  // the list sits over the diagram's place (which stays laid out but invisible), so the panel keeps the same size
  function syncNetMode() {
    $('net-mode').setAttribute('aria-checked', NL.list);
    if (NL.list) NM.on = false;
    $('net-map').setAttribute('aria-checked', NM.on);
    document.querySelector('.net-panel').classList.toggle('as-list', NL.list); $('net-list').hidden = !NL.list;
    document.querySelector('.net-panel').classList.toggle('as-map', NM.on); $('map-wrap').hidden = !NM.on;
    $('net-hint').textContent = t(NL.list ? 'listHint' : NM.on ? 'mapHint' : 'netHint');
    if (NM.map) setTimeout(() => { if (NM.map) { NM.map.invalidateSize(); styleMap(); setBasemap(NM.base); } }, 0);
    const d = $('nl-dir'); d.textContent = NL.desc ? '↑' : '↓'; d.setAttribute('aria-pressed', NL.desc);
    d.title = t(NL.desc ? 'sortDesc' : 'sortAsc'); d.setAttribute('aria-label', d.title);
  }
  function listItems() {
    const b = curBasin(); if (!b) return { all: [], rows: [] };
    const R = OUT ? OUT.results : null, idx = {};
    (OUT ? OUT.order : b.elements.map(e => e.name)).forEach((n, i) => { idx[n] = i; });
    const all = b.elements.map(e => ({ e, r: R && R[e.name], i: idx[e.name] ?? 1e9 }));
    const q = NL.q.trim().toLowerCase();
    const kindOk = (e) => !NL.kind || (NL.kind === WEIR ? isWeir(e) : e.kind === NL.kind);
    const rows = all.filter(x => kindOk(x.e) && (!q || x.e.name.toLowerCase().includes(q)));
    // ascending = A → Z, small → large, upstream → downstream; elements without a result go last either way
    const dir = NL.desc ? -1 : 1, val = (x) => !x.r ? null : NL.sort === 'peak' ? x.r.stats.peak : x.r.area;
    const cmp = NL.sort === 'name' ? (a, b) => dir * a.e.name.localeCompare(b.e.name, undefined, { numeric: true, sensitivity: 'base' })
      : NL.sort === 'peak' || NL.sort === 'area' ? (a, b) => { const va = val(a), vb = val(b); return va == null || vb == null ? (va == null) - (vb == null) : dir * (va - vb); }
      : () => 0;
    rows.sort((a, b) => cmp(a, b) || dir * (a.i - b.i));
    return { all, rows };
  }
  // small outflow sparkline, scaled to the element's own peak (the number beside it gives the size)
  function spark(data) {
    const W = 92, Hh = 20, n = data ? data.length : 0; if (n < 2) return '<span></span>';
    const k = Math.max(1, Math.ceil(n / 92)), pts = [];
    for (let i = 0; i < n; i += k) { let m = 0; for (let j = i; j < Math.min(n, i + k); j++) m = Math.max(m, data[j]); pts.push(m); }
    const mx = Math.max(...pts) || 1, dx = W / ((pts.length - 1) || 1);
    const line = pts.map((v, i) => `${i ? 'L' : 'M'}${(i * dx).toFixed(1)},${(Hh - 1 - v / mx * (Hh - 2)).toFixed(1)}`).join('');
    return `<svg viewBox="0 0 ${W} ${Hh}" aria-hidden="true"><path class="a" d="${line}L${W},${Hh}L0,${Hh}Z"/><path d="${line}"/></svg>`;
  }
  function renderList() {
    if (!NL.list) return;
    const { all, rows } = listItems(), box = $('nl'), hadFocus = box.contains(document.activeElement);
    // selects are rebuilt only when their content changes, so an open dropdown is not closed by a redraw
    const kinds = [...new Set(all.map(x => x.e.kind))], key = LANG + '|' + kinds.join(',') + '|' + all.length + '|' + !!OUT;
    if (key !== NL.optKey) {
      NL.optKey = key;
      const weirs = all.filter(x => isWeir(x.e)).length;
      if (NL.kind && !(NL.kind === WEIR ? weirs : kinds.includes(NL.kind))) NL.kind = '';
      const kl = t('kind');
      $('nl-kind').innerHTML = `<option value="">${esc(t('listAll', all.length))}</option>` + kinds.map(k => `<option value="${esc(k)}"${k === NL.kind ? ' selected' : ''}>${esc(kl[k] || k)} (${all.filter(x => x.e.kind === k).length})</option>`).join('')
        + (weirs ? `<option value="${WEIR}"${NL.kind === WEIR ? ' selected' : ''}>${esc(t('listWeir'))} (${weirs})</option>` : '');
      $('nl-sort').innerHTML = [['order', 'sortOrder'], ['name', 'sortName'], ['peak', 'sortPeak'], ['area', 'sortArea']]
        .map(([v, l]) => `<option value="${v}"${v === NL.sort ? ' selected' : ''}>${esc(t(l))}</option>`).join('');
    }
    const q = NL.q.trim(), kl = t('kind'), u = OUT ? OUT.u : null;
    const hl = (name) => {
      const i = q ? name.toLowerCase().indexOf(q.toLowerCase()) : -1;
      return i < 0 ? esc(name) : esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + q.length)) + '</mark>' + esc(name.slice(i + q.length));
    };
    const focusName = rows.some(x => x.e.name === selected) ? selected : rows[0] && rows[0].e.name;
    box.innerHTML = rows.length ? rows.map(({ e, r }) => {
      const sel = e.name === selected;
      const sub = (kl[e.kind] || e.kind) + (r && r.area ? ` · ${fAuto(r.area)} ${u.area}` : '') + (e.downstream ? ` · → ${e.downstream}` : '');
      return `<div class="nl-row${sel ? ' sel' : ''}" role="option" aria-selected="${sel}" tabindex="${e.name === focusName ? 0 : -1}" data-name="${esc(e.name)}">`
        + `<span class="n" title="${esc(e.name)}">${hl(e.name)}</span><span class="k" title="${esc(sub)}">${esc(sub)}</span>`
        + `<span class="p">${r ? fAuto(r.stats.peak) + `<small>${esc(u.flow)}</small>` : ''}</span>${r ? spark(r.outflow) : '<span></span>'}</div>`;
    }).join('') : `<div class="nl-empty">${esc(t('listNone'))}</div>`;
    const fsel = $('nl-kind'), fname = NL.kind && fsel.selectedOptions[0] ? fsel.selectedOptions[0].textContent.replace(/\s*\(\d+\)$/, '') : '';
    $('nl-search').classList.toggle('on', !!NL.kind);
    fsel.title = fname ? t('listFiltered', fname) : t('listKind');
    $('nl-count').textContent = t('listCount', rows.length, all.length, u && u.flow) + (fname ? ' · ' + t('listFiltered', fname) : '');
    const cur = box.querySelector('.nl-row.sel');
    if (cur) { if (hadFocus) cur.focus({ preventScroll: true }); scrollRowIntoView(cur); }
  }
  function scrollRowIntoView(row) {
    const box = $('nl'), top = row.offsetTop, bot = top + row.offsetHeight;
    if (top < box.scrollTop) box.scrollTop = top - 4; else if (bot > box.scrollTop + box.clientHeight) box.scrollTop = bot - box.clientHeight + 4;
  }
  // move the selection through the rows now shown (step ±n, or jump to first/last)
  function listStep(step) {
    const names = [...$('nl').querySelectorAll('.nl-row')].map(r => r.dataset.name); if (!names.length) return;
    const i = names.indexOf(selected);
    const j = step === 'first' ? 0 : step === 'last' ? names.length - 1 : i < 0 ? (step > 0 ? 0 : names.length - 1) : Math.min(names.length - 1, Math.max(0, i + step));
    if (names[j] !== selected) select(names[j]);
  }
  $('net-mode').addEventListener('click', () => {
    NL.list = !NL.list; if (NL.list) NM.on = false; store.set('hms-netview', NL.list ? 'list' : 'net'); syncNetMode();
    if (NL.list) renderList();
  });
  $('nl-q').addEventListener('input', () => { NL.q = $('nl-q').value; renderList(); });
  $('nl-q').addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); listStep(ev.key === 'ArrowDown' ? 1 : -1); }
    else if (ev.key === 'Enter') { ev.preventDefault(); const rows = [...$('nl').querySelectorAll('.nl-row')]; if (rows.length && !rows.some(r => r.dataset.name === selected)) select(rows[0].dataset.name); }
    else if (ev.key === 'Escape' && NL.q) { ev.preventDefault(); $('nl-q').value = NL.q = ''; renderList(); }
  });
  $('nl-kind').addEventListener('change', () => { NL.kind = $('nl-kind').value; renderList(); });
  $('nl-sort').addEventListener('change', () => { NL.sort = $('nl-sort').value; store.set('hms-nlsort', NL.sort); renderList(); });
  $('nl-dir').addEventListener('click', () => { NL.desc = !NL.desc; store.set('hms-nldir', NL.desc ? 'desc' : 'asc'); syncNetMode(); renderList(); });
  $('nl').addEventListener('click', (ev) => { const r = ev.target.closest('.nl-row'); if (r) { r.focus({ preventScroll: true }); select(r.dataset.name); } });
  $('nl').addEventListener('keydown', (ev) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: 'first', End: 'last', PageDown: 10, PageUp: -10 }[ev.key];
    if (step !== undefined) { ev.preventDefault(); listStep(step); return; }
    const r = ev.target.closest('.nl-row');
    if (r && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); select(r.dataset.name); }
    else if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) $('nl-q').focus(); // typing in the list goes to the search box
  });

  // ---------- charts ----------
  function niceMax(v) {
    if (!(v > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  let chart = null;
  function renderSelected() {
    const b = curBasin(), el = b && selected ? b.elements.find(e => e.name === selected) : null;
    $('el-kind').textContent = el ? (t('kind')[el.kind] || el.kind) : '';
    $('el-name').textContent = el ? el.name : '';
    const r = OUT && el ? OUT.results[selected] : null;
    const empty = $('chart-empty');
    if (!r) {
      $('el-chips').innerHTML = ''; $('legend').innerHTML = ''; $('fit').hidden = true; $('hyeto').innerHTML = ''; $('hydro').innerHTML = ''; $('hyeto').hidden = true; $('hydro').hidden = true; chart = null;
      empty.textContent = t('emptyRun'); empty.hidden = !S; return;
    }
    empty.hidden = true; $('hydro').hidden = false;
    const u = OUT.u, oel = OUT.basin.elements.find(e => e.name === selected);
    const chips = [t('cArea', fAuto(r.area), u.area)];
    if (r.upstream.length) chips.push(t('cFrom', r.upstream.join(', ')));
    if (oel.downstream) chips.push(t('cTo', oel.downstream));
    if (oel.kind === 'Subbasin') chips.push(t('cRain', fAuto(r.totals.precip), u.depth), t('cExcess', fAuto(r.totals.excess), u.depth));
    if (oel.kind === 'Reservoir') chips.push(t('cMaxElev', fAuto(Math.max(...r.elevation)), u.metric ? 'm' : 'ft'), t('cMaxStor', fAuto(Math.max(...r.storage)), r.storageUnits.toLowerCase()));
    if (oel.kind === 'Diversion') { chips.push(t('cDivTo', r.divertTo)); chips.push(t('cDivVol', fAuto(r.diverted.reduce((a, v) => a + v, 0) * OUT.dtH * 3600 * u.volFactor), u.vol)); }
    let html = chips.map(c => `<span class="chip">${esc(c)}</span>`).join('');
    if (oel.kind === 'Reach' && oel.route.method === 'Muskingum') {
      const K = oel.route.K / oel.route.steps, X = oel.route.X, dt = OUT.control.dtMin / 60;
      if (dt < 2 * K * X) html += `<span class="chip warn">${esc(t('c0neg'))}</span>`;
      if (dt > 2 * K * (1 - X)) html += `<span class="chip warn">${esc(t('c2neg'))}</span>`;
    }
    const ob = r.observed;
    const dv = ob && deriveOf(ob.gage);
    if (ob) html += ob.error ? `<span class="chip warn">${esc(t('cObsErr', ob.gage, ob.error))}</span>` : `<span class="chip${dv ? ' csv' : ''}">${esc(t('cObs', ob.gage + (dv ? ' = ' + t('obsDerived', dv.from || ob.gage, dv.factor) : '')))}</span>`;
    $('el-chips').innerHTML = html;
    const series = [{ key: 'out', label: t('outflow'), color: 'var(--s-out)', data: r.outflow, stats: r.stats }];
    if (r.inflow && ['Reach', 'Reservoir', 'Diversion'].includes(oel.kind)) series.push({ key: 'in', label: t('inflow'), color: 'var(--s-inflow)', data: r.inflow, dash: true });
    if (oel.kind === 'Diversion') series.push({ key: 'div', label: t('diverted'), color: 'var(--s-base)', data: r.diverted, dash: true });
    if (oel.kind === 'Reservoir' && r.structures.length > 1) r.structures.forEach((st, j) => { if (st.flow.some(v => v > 0)) series.push({ key: 'st' + j, label: t('structFlow', st.method || st.type), color: j ? 'var(--s-ref)' : 'var(--s-base)', data: st.flow, dash: true }); });
    if (oel.kind === 'Subbasin' && r.base.some(v => v > 0)) series.push({ key: 'base', label: t('baseflow'), color: 'var(--s-base)', data: r.base, dash: true });
    if (ob && ob.stats) series.push({ key: 'obs', label: t('observed', ob.gage), color: 'var(--ink)', data: ob.values, thin: true });
    if (HOOK.series) HOOK.series(series, { name: selected, r, el: oel, ob });
    const isSub = oel.kind === 'Subbasin';
    $('legend').innerHTML = series.map(s => `<span><span class="lkey${s.dash ? ' dash' : ''}" style="border-color:${s.color}"></span>${esc(s.label)}</span>`).join('')
      + (isSub ? `<span><span class="swatch" style="background:var(--precip)"></span>${esc(t('rain'))}</span><span><span class="swatch" style="background:var(--excess)"></span>${esc(t('excess'))}</span>` : '')
      + (HOOK.legend ? HOOK.legend(selected) : '');
    const ref = refFor(); const rr = ref && ref.match && ref.r.elements[selected];
    chart = { series, isSub, r, rr };
    renderFit(ob, dv ? null : rr && rr.obs); // HEC-HMS fit stats are for the gage's own record
    drawCharts();
  }
  function renderFit(ob, hr) {
    const box = $('fit');
    if (!ob || ob.error) { box.hidden = true; return; }
    box.hidden = false;
    if (!ob.stats) { box.innerHTML = `<div class="fit-head"><h3>${esc(t('fitTitle'))}</h3><span class="hint">${esc(t('fitNone', ob.gage))}</span></div>`; return; }
    const st = ob.stats, u = OUT.u, f = (v, d) => isFinite(v) ? v.toFixed(d) : '—', hf = (k, d) => hr && isFinite(hr[k]) ? (d == null ? fAuto(hr[k]) : hr[k].toFixed(d)) : null;
    const cell = (k, v, unit, h, sub) => `<div><span class="k">${esc(k)}</span><span class="v">${v}${unit ? `<small>${esc(unit)}</small>` : ''}</span>${sub ? `<span class="k">${esc(sub)}</span>` : ''}${h != null ? `<span class="h">${esc(t('fHms', h))}</span>` : ''}</div>`;
    // decimals as the HEC-HMS results table shows them
    const rows = [
      [t('fObsPeak'), fAuto(st.max), u.flow, hf('max'), H.fmtDateTime(st.maxTime)],
      [t('fObsVol'), fAuto(st.vol), u.vol, null],
      ['Nash-Sutcliffe (NSE)', f(st.nse, 3), '', hf('nse', 3)],
      ['RMSE Std Dev (RSR)', f(st.rsr, 3), '', hf('rsr', 3)],
      ['Percent Bias', f(st.pbias, 2), '%', hf('pbias', 2)],
      ['R²', f(st.r2, 3), '', hf('r2', 3)],
      ['Modified KGE', f(st.kge, 3), '', hf('kge', 3)],
      ['r', f(st.r, 3), '', hf('r', 3)],
      ['Bias ratio β', f(st.beta, 3), '', hf('beta', 3)],
      ['Variability ratio γ', f(st.gamma, 3), '', hf('gamma', 3)],
    ];
    box.innerHTML = `<div class="fit-head"><h3>${esc(t('fitTitle'))}</h3><span class="hint">${esc(t('fitHint', st.n.toLocaleString('en-US'), ob.gage))}</span></div><div class="fit-grid">${rows.map(r => cell(...r)).join('')}</div>`;
  }
  function timeTicks(a, b) {
    const span = (b - a) / 3600000;
    const steps = [0.25, 0.5, 1, 2, 3, 6, 12, 24, 48, 72, 168, 336, 720];
    const hstep = steps.find(s => span / s <= 8) || 720;
    const ms = hstep * 3600000, out = [];
    for (let x = Math.ceil(a / ms) * ms; x <= b; x += ms) out.push(x);
    return { ticks: out, daily: hstep >= 24 };
  }
  // chart time zoom: CZ = [from, to] in ms, null = whole run; kept when switching element so periods compare easily
  let CZ = null;
  function chartView() {
    const T = OUT.times, N = T.length, t0 = T[0], t1 = T[N - 1];
    let [a, b] = CZ || [t0, t1];
    const minSpan = Math.min(t1 - t0, 4 * ((t1 - t0) / ((N - 1) || 1))); // at least 4 time steps
    if (!(b - a > 0) || b - a >= t1 - t0) { CZ = null; return { a: t0, b: t1, i0: 0, i1: N - 1 }; }
    if (b - a < minSpan) { const m = (a + b) / 2; a = m - minSpan / 2; b = m + minSpan / 2; }
    if (a < t0) { b += t0 - a; a = t0; } if (b > t1) { a -= b - t1; b = t1; }
    CZ = [a, b];
    const pos = (v) => (v - t0) / ((t1 - t0) || 1) * (N - 1);
    return { a, b, i0: Math.max(0, Math.floor(pos(a))), i1: Math.min(N - 1, Math.ceil(pos(b))) };
  }
  function drawCharts() {
    if (!chart || !OUT) return;
    const { series, isSub, r, rr } = chart, u = OUT.u, T = OUT.times, N = T.length;
    const { a: t0, b: t1, i0, i1 } = chartView(), n = i1 - i0;
    $('c-reset').hidden = !CZ;
    const W = Math.max(320, $('chart-box').clientWidth), ml = 58, mr = 16, pw = W - ml - mr;
    const xt = (v) => ml + (v - t0) / ((t1 - t0) || 1) * pw;
    const x = (i) => xt(T[i]);
    const { ticks, daily } = timeTicks(t0, t1);
    const clip = (id, h) => `<clipPath id="${id}"><rect x="${ml}" y="0" width="${pw}" height="${h}"/></clipPath>`;
    // shaded spans (e.g. periods where data were filled), drawn under everything else
    const bands = (HOOK.bands && HOOK.bands(selected)) || [];
    const bandSvg = (top, bottom) => bands.map(([a, b, color]) => {
      const xa = xt(Math.max(a, t0)), xb = xt(Math.min(b, t1));
      return xb > xa ? `<rect x="${xa.toFixed(1)}" y="${top}" width="${(xb - xa).toFixed(1)}" height="${bottom - top}" fill="${color || 'var(--band)'}"/>` : '';
    }).join('');
    const hy = $('hyeto');
    if (isSub) {
      const k = Math.max(1, Math.ceil(n / 240)), bars = [];
      for (let i = Math.max(1, i0 + 1); i <= i1; i += k) { let p = 0, e = 0; for (let j = i; j < Math.min(i1 + 1, i + k); j++) { p += r.precip[j]; e += r.excess[j]; } bars.push([i, Math.min(i1, i + k - 1), p, e]); }
      const hh = 96, mt = 8, mb = 6;
      const pmax = niceMax(Math.max(0, ...bars.map(b => b[2])) * 1.05);
      const y = (v) => mt + (v / pmax) * (hh - mt - mb);
      let s = bandSvg(mt, hh - mb) + `<g class="axis"><line class="g" x1="${ml}" x2="${W - mr}" y1="${mt}" y2="${mt}"/><line class="g" x1="${ml}" x2="${W - mr}" y1="${y(pmax)}" y2="${y(pmax)}"/>`;
      s += `<text x="${ml - 6}" y="${y(pmax) + 4}" text-anchor="end">${fAuto(pmax)}</text><text x="${ml - 6}" y="${mt + 4}" text-anchor="end">0</text>`;
      s += `<text class="ttl" x="${ml}" y="${hh + 8}">${esc(t('rainPer', t('dt', OUT.control.dtMin * k), u.depth))}</text></g>`;
      s += clip('hclip', hh) + '<g clip-path="url(#hclip)">';
      for (const [a, b, p, e] of bars) {
        if (p <= 0) continue;
        const xa = xt(T[a - 1]), bw = Math.max(0.8, xt(T[b]) - xa - (k > 1 || n < 200 ? 0.6 : 0));
        s += `<rect x="${xa.toFixed(1)}" y="${mt}" width="${bw.toFixed(1)}" height="${(y(p) - mt).toFixed(1)}" fill="var(--precip)"/>`;
        if (e > 0) s += `<rect x="${xa.toFixed(1)}" y="${mt}" width="${bw.toFixed(1)}" height="${(y(e) - mt).toFixed(1)}" fill="var(--excess)" opacity="0.85"/>`;
      }
      s += '</g>';
      s += `<line id="hx" x1="0" x2="0" y1="${mt}" y2="${hh - mb}" stroke="var(--ink-2)" stroke-width="1" visibility="hidden"/>`;
      hy.setAttribute('viewBox', `0 0 ${W} ${hh + 12}`); hy.innerHTML = s; hy.hidden = false;
    } else { hy.hidden = true; hy.innerHTML = ''; }
    const hh = 300, mt = 12, mb = 40;
    const smax = (a) => { let m = 0; for (let i = i0; i <= i1; i++) if (a[i] > m) m = a[i]; return m; }; // visible part only; NaN-safe (observed gaps)
    const rrIn = rr && rr.peakTime >= t0 && rr.peakTime <= t1;
    const ymax = niceMax(Math.max(...series.map(s => smax(s.data)), rrIn ? rr.peak : 0) * 1.08);
    const y = (v) => mt + (1 - v / ymax) * (hh - mt - mb);
    let s = bandSvg(mt, hh - mb) + '<g class="axis">';
    for (let k = 0; k <= 5; k++) {
      const v = ymax * k / 5, yy = y(v);
      s += `<line class="${k === 0 ? 'base' : 'g'}" x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}"/><text x="${ml - 6}" y="${yy + 4}" text-anchor="end">${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}</text>`;
    }
    const every = pw < 420 ? 2 : 1;
    let lastDay = null;
    ticks.forEach((tk, j) => {
      if (j % every) return;
      const day = H.fmtDate(tk).slice(0, 5);
      s += `<line class="g" x1="${xt(tk)}" x2="${xt(tk)}" y1="${hh - mb}" y2="${hh - mb + 4}"/><text x="${xt(tk)}" y="${hh - mb + 16}" text-anchor="middle">${daily ? day : H.fmtTime(tk)}</text>`;
      if (!daily && day !== lastDay) { s += `<text x="${xt(tk)}" y="${hh - mb + 29}" text-anchor="middle">${day}</text>`; lastDay = day; }
    });
    s += `<text class="ttl" x="${ml}" y="${hh - 1}">${u.flow}</text></g>`;
    const stride = Math.max(1, Math.floor(n / 1600)); // keep peaks when thinning long series
    s += clip('yclip', hh) + '<g clip-path="url(#yclip)">';
    for (const se of series) {
      let d = '', pen = false;
      for (let i = i0; i <= i1; i += stride) {
        let v = se.data[i], vi = i;
        if (stride > 1) for (let j = i; j < Math.min(i1 + 1, i + stride); j++) if (se.data[j] > v || (isNaN(v) && !isNaN(se.data[j]))) { v = se.data[j]; vi = j; }
        if (isNaN(v)) { pen = false; continue; } // gap in observed data
        d += (pen ? 'L' : 'M') + x(vi).toFixed(1) + ',' + y(v).toFixed(1); pen = true;
      }
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.thin ? 1.5 : 2}" stroke-linejoin="round" ${se.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
    }
    s += '</g>';
    const o = series[0], pi = o.stats.peakIndex, px = x(pi), py = y(o.data[pi]);
    const anchor = px > W - 200 ? 'end' : 'start';
    if (T[pi] >= t0 && T[pi] <= t1) {
      s += `<circle cx="${px}" cy="${py}" r="4.5" fill="${o.color}" stroke="var(--surface)" stroke-width="2"/>`;
      s += `<text x="${px + (anchor === 'start' ? 8 : -8)}" y="${py - 8}" text-anchor="${anchor}" style="font:500 11.5px var(--font-mono);fill:var(--ink)">${fAuto(o.data[pi])} @ ${H.fmtDateTime(o.stats.peakTime)}</text>`;
    }
    if (rrIn) {
      const rx = xt(rr.peakTime), ry = y(rr.peak);
      s += `<path d="M${rx - 6},${ry} L${rx},${ry - 6} L${rx + 6},${ry} L${rx},${ry + 6} Z" fill="none" stroke="var(--s-ref)" stroke-width="2"/>`;
      s += `<text x="${rx + (anchor === 'start' ? 8 : -8)}" y="${ry + 16}" text-anchor="${anchor}" style="font:500 11.5px var(--font-mono);fill:var(--s-ref)">HEC-HMS ${fAuto(rr.peak)} @ ${H.fmtTime(rr.peakTime)}</text>`;
    }
    s += `<line id="cx" x1="0" x2="0" y1="${mt}" y2="${hh - mb}" stroke="var(--ink-2)" stroke-width="1" visibility="hidden"/><g id="dots"></g>`;
    s += `<rect id="hit" x="${ml}" y="0" width="${pw}" height="${hh - mb}" fill="transparent"/>`;
    const hd = $('hydro'); hd.setAttribute('viewBox', `0 0 ${W} ${hh}`); hd.innerHTML = s;
    chart.geom = { x, y, ml, pw, W, N, t0, t1 };
  }
  // time under the pointer, from the hydrograph's geometry (the hyetograph shares its x axis)
  function chartTime(ev) {
    const { ml, pw, W, t0, t1 } = chart.geom, rect = $('hydro').getBoundingClientRect();
    const sx = (ev.clientX - rect.left) * (W / (rect.width || 1));
    return t0 + Math.max(0, Math.min(1, (sx - ml) / pw)) * (t1 - t0);
  }
  function hover(ev) {
    if (!chart || !chart.geom) return;
    const { x, y, N } = chart.geom, T = OUT.times, u = OUT.u;
    const i = Math.max(0, Math.min(N - 1, Math.round((chartTime(ev) - T[0]) / ((T[N - 1] - T[0]) || 1) * (N - 1))));
    const xx = x(i);
    for (const id of ['cx', 'hx']) { const l = $(id); if (l) { l.setAttribute('x1', xx); l.setAttribute('x2', xx); l.setAttribute('visibility', 'visible'); } }
    $('dots').innerHTML = chart.series.filter(se => !isNaN(se.data[i])).map(se => `<circle cx="${xx}" cy="${y(se.data[i])}" r="4" fill="${se.color}" stroke="var(--surface)" stroke-width="2"/>`).join('');
    let h = `<span class="t">${esc(t('at', H.fmtDateTime(T[i])))}</span>`;
    for (const se of chart.series) h += `<span class="r"><span><span class="lkey${se.dash ? ' dash' : ''}" style="border-color:${se.color};margin-right:6px"></span>${esc(se.label)}</span><b>${isNaN(se.data[i]) ? '—' : fAuto(se.data[i]) + ' ' + u.flow}</b></span>`;
    if (chart.isSub) h += `<span class="r"><span>${esc(t('rainExcess'))}</span><b>${chart.r.precip[i].toFixed(3)} / ${chart.r.excess[i].toFixed(3)} ${u.depth}</b></span>`;
    const tip = $('tip'); tip.innerHTML = h; tip.hidden = false;
    const box = $('chart-box').getBoundingClientRect(), px = ev.clientX - box.left, tw = tip.offsetWidth;
    tip.style.left = (px + 14 + tw > box.width ? px - tw - 14 : px + 14) + 'px';
    tip.style.top = Math.max(0, ev.clientY - box.top - 30) + 'px';
  }
  function unhover() {
    $('tip').hidden = true;
    for (const id of ['cx', 'hx']) { const l = $(id); if (l) l.setAttribute('visibility', 'hidden'); }
    const d = $('dots'); if (d) d.innerHTML = '';
  }
  $('hydro').addEventListener('pointermove', hover);
  $('hydro').addEventListener('pointerleave', unhover);
  // wheel zooms the time axis around the pointer, drag pans a zoomed chart, double-click or ⟲ shows the whole run
  $('chart-box').addEventListener('wheel', (ev) => {
    if (!chart || !chart.geom || !OUT) return;
    ev.preventDefault();
    const { t0, t1 } = chart.geom, at = chartTime(ev), f = Math.exp(ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015));
    const T = OUT.times, full = T[T.length - 1] - T[0], step = full / ((T.length - 1) || 1);
    const span = Math.max(Math.min(full, 4 * step), Math.min(full, (t1 - t0) * f));
    const a = at - (at - t0) * span / ((t1 - t0) || 1);
    CZ = span >= full ? null : [a, a + span];
    drawCharts(); hover(ev);
  }, { passive: false });
  let cdrag = null;
  $('chart-box').addEventListener('pointerdown', (ev) => {
    if (ev.button || !CZ || !chart || !chart.geom || ev.target.closest('button')) return;
    cdrag = { x: ev.clientX, z: CZ.slice(), id: ev.pointerId, moved: false };
  });
  $('chart-box').addEventListener('pointermove', (ev) => {
    if (!cdrag || ev.pointerId !== cdrag.id) return;
    const dx = ev.clientX - cdrag.x; if (!cdrag.moved && Math.abs(dx) < 3) return;
    if (!cdrag.moved) { cdrag.moved = true; $('chart-box').classList.add('drag'); try { $('chart-box').setPointerCapture(ev.pointerId); } catch (_) {} }
    const rect = $('hydro').getBoundingClientRect(), { pw, W } = chart.geom, span = cdrag.z[1] - cdrag.z[0];
    const dt = -dx * (W / (rect.width || 1)) / pw * span;
    CZ = [cdrag.z[0] + dt, cdrag.z[1] + dt]; drawCharts();
  });
  const cdragEnd = () => { cdrag = null; $('chart-box').classList.remove('drag'); };
  $('chart-box').addEventListener('pointerup', cdragEnd);
  $('chart-box').addEventListener('pointercancel', cdragEnd);
  $('chart-box').addEventListener('dblclick', () => { if (CZ) { CZ = null; drawCharts(); } });
  $('c-reset').addEventListener('click', () => { CZ = null; drawCharts(); });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawCharts, 120); });

  // ---------- parameter editor ----------
  // [HMS key, {th, en} label, unit key, min, max]; unit keys resolve per unit system
  const TL = (th, en) => ({ th, en });
  const PARAM_DEFS = {
    area: [['Area', TL('พื้นที่', 'Area'), 'area', 0.0001, null]],
    loss: {
      'Initial+Constant': [['Initial Loss', TL('การสูญเสียช่วงแรก', 'Initial loss'), 'depth', 0, null], ['Constant Loss Rate', TL('อัตราสูญเสียคงที่', 'Constant loss rate'), 'rate', 0, null], ['Percent Impervious Area', TL('พื้นที่ทึบน้ำ', 'Impervious area'), '%', 0, 100]],
      'SCS': [['Curve Number', TL('Curve Number', 'Curve number'), '', 1, 100], ['Initial Abstraction', TL('Initial Abstraction', 'Initial abstraction'), 'depth', 0, null], ['Percent Impervious Area', TL('พื้นที่ทึบน้ำ', 'Impervious area'), '%', 0, 100]],
    },
    transform: {
      'Clark': [['Time of Concentration', TL('เวลารวมตัว Tc', 'Time of concentration Tc'), 'hr', 0.01, null], ['Storage Coefficient', TL('สัมประสิทธิ์เก็บกัก R', 'Storage coefficient R'), 'hr', 0.01, null]],
      'SCS': [['Lag', TL('Lag time', 'Lag time'), 'min', 0.1, null]],
      'Snyder': [['Snyder Tp', TL('Lag time tp', 'Lag time tp'), 'hr', 0.01, null], ['Snyder Cp', TL('สัมประสิทธิ์ peak Cp', 'Peaking coefficient Cp'), '', 0.1, 1]],
    },
    reservoir: [['Initial Elevation', TL('ระดับน้ำเริ่มต้น', 'Initial elevation'), 'elev', null, null]],
    diversion: [['Maximum Diversion Flow', TL('อัตราผันสูงสุด', 'Maximum diversion flow'), 'flow', 0, null], ['Maximum Diversion Volume', TL('ปริมาตรผันสูงสุด', 'Maximum diversion volume'), 'kvol', 0, null]],
    baseflow: { 'Recession': [['Initial Discharge', TL('น้ำท่าเริ่มต้น', 'Initial discharge'), 'flow', 0, null], ['Initial Baseflow', TL('น้ำท่าเริ่มต้น', 'Initial discharge'), 'flow', 0, null], ['Initial Flow/Area Ratio', TL('น้ำท่าเริ่มต้นต่อพื้นที่', 'Initial flow per area'), 'fpa', 0, null], ['Recession Factor', TL('ค่าคงที่การลดลง', 'Recession constant'), 'perday', 0.01, 1], ['Threshold Flow To Peak Ratio', TL('threshold ต่อ peak', 'Threshold ratio to peak'), '', 0.01, 1], ['Threshold Flow', TL('threshold flow', 'Threshold flow'), 'flow', 0, null]] },
    route: {
      'Muskingum': [['Muskingum K', TL('เวลาเดินทาง K', 'Travel time K'), 'hr', 0.01, null], ['Muskingum x', TL('ค่าถ่วง x', 'Weighting x'), '', 0, 0.5], ['Muskingum Steps', TL('จำนวน subreach', 'Subreaches'), '', 1, 50]],
      'Lag': [['Lag', TL('Lag time', 'Lag time'), 'min', 0, null]],
    },
  };
  function renderParams() {
    const b = curBasin();
    $('p-title').textContent = selected ? t('paramsOf', selected) : t('params');
    if (!b || !selected) { $('params').innerHTML = ''; $('p-hint').textContent = ''; return; }
    const u = b.units;
    const unitOf = (k) => ({ area: u.area, depth: u.depth, rate: u.rate, fpa: u.flowPerArea, flow: u.flow, elev: u.metric ? 'm' : 'ft', kvol: u.metric ? '1000 m³' : 'ac-ft', perday: LANG === 'th' ? '/วัน' : '/day' }[k] ?? k);
    const idx = S.blocks.findIndex(x => x.name === selected && x.kind !== 'Basin');
    if (idx < 0) { $('params').innerHTML = ''; return; }
    const blk = S.blocks[idx], orig = JSON.parse(S.original)[idx], p = blk.props;
    $('p-hint').textContent = t('paramsHint', S.basinFile);
    const groups = [];
    if (blk.kind === 'Subbasin') {
      groups.push([t('area'), PARAM_DEFS.area, 'area']);
      groups.push([`Loss · ${p['LossRate'] || 'None'}`, PARAM_DEFS.loss[p['LossRate']] || [], p['LossRate']]);
      groups.push([`Transform · ${p['Transform'] || 'None'}`, PARAM_DEFS.transform[p['Transform']] || [], p['Transform']]);
      groups.push([`Baseflow · ${p['Baseflow'] || 'None'}`, PARAM_DEFS.baseflow[p['Baseflow']] || [], p['Baseflow']]);
    } else if (blk.kind === 'Reach') groups.push([`Routing · ${p['Route'] || 'None'}`, PARAM_DEFS.route[p['Route']] || [], p['Route']]);
    else if (blk.kind === 'Reservoir') groups.push([`Reservoir · ${p['Route'] || ''}`, PARAM_DEFS.reservoir, 'reservoir']);
    else if (blk.kind === 'Diversion') groups.push([`Diversion · ${p['Diverter'] || ''}`, PARAM_DEFS.diversion, 'diversion']);
    if (!groups.length) { $('params').innerHTML = `<p class="hint" style="grid-column:1/-1">${esc(t('noParams', blk.kind))}</p>` + obsHtml(blk, u); return; }
    let pdata = null;
    try { pdata = loadInputs().pdata; } catch (_) {}
    let h = '';
    for (const [title, defs, method] of groups) {
      h += `<div class="group-title">${esc(title)}</div>`;
      if (!defs.length && method && method !== 'None' && method !== 'User-Specified UH') h += `<p class="hint" style="grid-column:1/-1">${esc(t('noEdit'))}</p>`;
      for (const [key, lab, uk, min, max] of defs) {
        if (!(key in p) && key !== 'Initial Abstraction') continue;
        const id = 'p-' + key.replace(/\W+/g, '-').toLowerCase();
        const changed = p[key] !== orig[key];
        h += `<div class="field"><label for="${id}">${esc(lab[LANG])}<span class="u">${esc(unitOf(uk))}</span></label><input id="${id}" class="${changed ? 'changed' : ''}" data-key="${esc(key)}" data-min="${min}" data-max="${max ?? ''}" inputmode="decimal" value="${esc(p[key] ?? '')}" title="${esc(key)}${changed ? ' · ' + esc(t('fileVal', orig[key] ?? '')) : ''}"></div>`;
      }
      if (method === 'User-Specified UH') {
        const uh = pdata && pdata[p['Unit Hydrograph Name']];
        h += uh && uh.values
          ? `<div class="uh">${esc(t('uhInfo', uh.name, t('dt', uh.interval), uh.units || ''))}<br>${uh.values.map(v => v.toFixed(3)).join('  ')}</div>`
          : `<div class="uh">${esc(t('uhMissing', p['Unit Hydrograph Name'] || ''))}</div>`;
      }
    }
    $('params').innerHTML = h + obsHtml(blk, u);
  }
  // observed flow: pick a Flow gage from the .gage files, or import one from CSV
  function flowGageNames() {
    const s = new Set();
    for (const g of gageFiles()) for (const b of H.parseHms(P.texts[g])) if (b.kind === 'Gage' && /^flow$/i.test(b.props['Gage Type'] || '')) s.add(b.name);
    for (const n of Object.keys(P.flow || {})) s.add(n);
    return [...s];
  }
  function obsHtml(blk, u) {
    const cur = blk.props['Observed Hydrograph Gage'] || '', orig = JSON.parse(S.original)[S.blocks.indexOf(blk)]['Observed Hydrograph Gage'] || '';
    const names = flowGageNames(); if (cur && !names.includes(cur)) names.push(cur);
    const csv = !!(P.flow && P.flow[cur]), hasOut = !!(OUT && OUT.results[selected]);
    return `<div class="group-title">${esc(t('obsTitle'))}</div>`
      + `<div class="field"><label for="obs-gage">${esc(t('obsGage'))}<span class="u">${esc(u.flow)}</span></label><select id="obs-gage" class="${cur !== orig ? 'changed' : ''}"><option value="">${esc(t('obsNone'))}</option>${names.map(n => `<option${n === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`
      + (cur ? (() => {
        const d = P.derive && P.derive[cur], dd = P.deriveDefault && P.deriveDefault[cur], from = (d && d.from) || cur, k = d ? d.factor : 1;
        const ch = JSON.stringify(d || null) !== JSON.stringify(dd || null) ? ' changed' : '';
        return `<div class="field"><label for="obs-from">${esc(t('obsFrom', cur))}</label><select id="obs-from" class="${ch}">${names.map(n => `<option${n === from ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`
          + `<div class="field"><label for="obs-factor">${esc(t('obsFactor'))}</label><input id="obs-factor" class="${ch}" inputmode="decimal" value="${esc(String(k))}"></div>`;
      })() : '')
      + `<div class="row-actions" style="align-self:end"><button class="btn ghost" id="obs-import">${esc(t('obsImport'))}</button><button class="btn ghost" id="obs-export"${hasOut ? '' : ` disabled title="${esc(t('obsNoRun'))}"`}>${esc(t('obsExport'))}</button>${csv ? `<button class="btn ghost" id="obs-clear">${esc(t('obsClear'))}</button>` : ''}</div>`
      + `<p class="hint" style="grid-column:1/-1">${t('obsHint')}</p>`;
  }
  function setObserved(blk, name) {
    const k = 'Observed Hydrograph Gage';
    if (name) { if (!(k in blk.props)) blk.order.push(k); blk.props[k] = name; }
    else { delete blk.props[k]; blk.order = blk.order.filter(x => x !== k); }
  }
  const selBlock = () => S.blocks.find(b => b.name === selected && b.kind !== 'Basin');
  async function importFlow(file) {
    if (!file || !S || !selected) return;
    try {
      const blk = selBlock(), cur = blk.props['Observed Hydrograph Gage'] || '';
      const c = readCsv(await file.text(), flowUnit, curBasin().units.metric ? 'M3/S' : 'CFS');
      const col = c.head.find(h => h.name === selected || (cur && h.name === cur)) || (c.head.length === 1 ? c.head[0] : null);
      if (!col) throw new Error(t('obsErrCols', [selected, cur].filter(Boolean).join(' / ')));
      const name = `${selected} (CSV)`;
      P.flow = { ...(P.flow || {}), [name]: c.series(col, NaN, v => v >= 0 ? v : NaN) };
      setObserved(blk, name);
      showError(null);
      renderParams(); markChanged();
      $('runlog').innerHTML = `<span class="pend">● ${esc(t('obsLoaded', c.rows.toLocaleString(), col.name, H.fmtDateTime(c.a), H.fmtDateTime(c.b)))}</span>`;
    } catch (e) { showError(e.message); }
  }
  function exportFlow() {
    const r = OUT && OUT.results[selected]; if (!r) return;
    const unit = OUT.u.metric ? 'm3/s' : 'cfs', ob = r.observed && r.observed.values ? r.observed : null;
    const cell = (s) => /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s, num = (v) => isFinite(v) ? String(+v.toFixed(4)) : '';
    const extra = (HOOK.flowCols && HOOK.flowCols(selected)) || []; // [{ head, values }]; string values are written as text
    let csv = ['Date Time', `${selected} simulated (${unit})`, ...(ob ? [`${ob.gage} (${unit})`] : []), ...extra.map(c => c.head)].map(cell).join(',') + '\r\n';
    OUT.times.forEach((tm, i) => { csv += [new Date(tm).toISOString().slice(0, 16).replace('T', ' '), num(r.outflow[i]), ...(ob ? [num(ob.values[i])] : []), ...extra.map(c => typeof c.values[i] === 'string' ? cell(c.values[i]) : num(c.values[i]))].join(',') + '\r\n'; });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `flow_${selected.replace(/[^\w฀-๿-]+/g, '_')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function deriveOf(name) { const d = P && P.derive && P.derive[name]; return d && ((d.from && d.from !== name) || d.factor !== 1) ? d : null; }
  $('params').addEventListener('change', (ev) => {
    const id = ev.target.id;
    if (id === 'obs-gage') { setObserved(selBlock(), ev.target.value); renderParams(); markChanged(); return; }
    if (id !== 'obs-from' && id !== 'obs-factor') return;
    const cur = selBlock().props['Observed Hydrograph Gage'], from = $('obs-from').value, k = parseFloat($('obs-factor').value);
    if ($('obs-factor').value.trim() === '' || !(k >= 0)) { $('obs-factor').setAttribute('aria-invalid', 'true'); $('runlog').innerHTML = `<span class="bad">${esc(t('obsErrFactor'))}</span>`; return; }
    P.derive = { ...(P.derive || {}) };
    if (from === cur && k === 1) delete P.derive[cur]; else P.derive[cur] = { from, factor: k };
    renderParams(); markChanged();
  });
  $('params').addEventListener('click', (ev) => {
    const id = ev.target.id;
    if (id === 'obs-import') $('obs-file').click();
    else if (id === 'obs-export') exportFlow();
    else if (id === 'obs-clear') {
      const blk = selBlock(), cur = blk.props['Observed Hydrograph Gage'];
      delete P.flow[cur];
      setObserved(blk, JSON.parse(S.original)[S.blocks.indexOf(blk)]['Observed Hydrograph Gage'] || '');
      renderParams(); markChanged();
    }
  });
  $('obs-file').addEventListener('change', (e) => { importFlow(e.target.files[0]); e.target.value = ''; });
  $('params').addEventListener('input', (ev) => {
    const inp = ev.target; if (!inp.dataset.key) return;
    const v = parseFloat(inp.value), min = parseFloat(inp.dataset.min), max = inp.dataset.max === '' ? Infinity : parseFloat(inp.dataset.max);
    const ok = inp.value.trim() !== '' && !isNaN(v) && v >= min && v <= max && (inp.dataset.key !== 'Muskingum Steps' || Number.isInteger(v));
    inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (!ok) { $('runlog').innerHTML = `<span class="bad">${esc(t('badRange', inp.dataset.key, min, max === Infinity ? '∞' : max))}</span>`; return; }
    const blk = S.blocks.find(b => b.name === selected && b.kind !== 'Basin');
    if (!(inp.dataset.key in blk.props)) blk.order.push(inp.dataset.key);
    blk.props[inp.dataset.key] = inp.value.trim();
    inp.classList.toggle('changed', blk.props[inp.dataset.key] !== JSON.parse(S.original)[S.blocks.indexOf(blk)][inp.dataset.key]);
    markChanged();
  });

  // ---------- summary table ----------
  const errClass = (v) => { const a = Math.abs(v); return a < 3 ? 'err-lo' : a < 10 ? 'err-mid' : 'err-hi'; };
  function renderTable() {
    if (!OUT) { $('summary').innerHTML = ''; $('t-hint').textContent = ''; return; }
    const u = OUT.u, ref = refFor(), withRef = ref && ref.match;
    $('t-hint').textContent = withRef ? t('tRef', S.runName, ref.r.executed || '?') : t('tNoRef');
    let h = `<thead><tr><th>${t('thEl')}</th><th>${t('thKind')}</th><th>${esc(t('thArea', u.area))}</th><th class="sep">${esc(t('thPeak', u.flow))}</th><th>${t('thTime')}</th><th>${esc(t('thVol', u.vol))}</th><th>${esc(t('thDepth', u.depth))}</th>`
      + (withRef ? `<th class="sep">${t('thRef')}</th><th>${t('thRefTime')}</th><th>${t('thErr')}</th>` : '') + `</tr></thead><tbody>`;
    for (const name of OUT.order) {
      const r = OUT.results[name], rr = withRef ? ref.r.elements[name] : null;
      h += `<tr data-name="${esc(name)}" tabindex="0" class="${name === selected ? 'sel' : ''}"><td>${esc(name)}</td><td>${r.kind}</td><td>${fAuto(r.area)}</td>
        <td class="sep">${fAuto(r.stats.peak)}</td><td>${H.fmtDateTime(r.stats.peakTime)}</td><td>${fAuto(r.stats.vol)}</td><td>${fAuto(r.stats.depth)}</td>`;
      if (withRef) { const e = rr ? pct(r.stats.peak, rr.peak) : NaN; h += `<td class="sep">${rr ? fAuto(rr.peak) : '—'}</td><td>${rr && rr.peakTime ? H.fmtDateTime(rr.peakTime) : '—'}</td><td class="${errClass(e)}">${sgn(e)}</td>`; }
      h += '</tr>';
    }
    $('summary').innerHTML = h + '</tbody>';
  }
  $('summary').addEventListener('click', (ev) => { const tr = ev.target.closest('tr[data-name]'); if (tr) select(tr.dataset.name); });
  $('summary').addEventListener('keydown', (ev) => { const tr = ev.target.closest('tr[data-name]'); if (tr && ev.key === 'Enter') select(tr.dataset.name); });

  // ---------- files ----------
  function fileText(name) {
    if (!P) return '';
    if (S && name === S.basinFile && S.blocks) return H.writeHms(S.blocks);
    if (S && name === S.controlFile && S.ctlBlocks) return H.writeHms(S.ctlBlocks);
    const d = P.dss[lc(name)];
    if (d) {
      if (d.error) return t('unreadable', d.error);
      return t('dssHead', d.records.length) + '\n\n' + d.records.map(r => `${r.path}\n     ${r.values ? `${r.pattern ? t('dssPat') : t('dssTs')} · ${t('dssVals', r.n)} · ${r.units} ${r.dataType}` : t('dssSkip', r.type)}`).join('\n');
    }
    if (P.geo[lc(name)]) { try { return Object.entries(geoOf(name)).map(([k, v]) => `${k}: ${v.length}\n` + v.map(f => '     ' + f.name).join('\n')).join('\n'); } catch (e) { return t('unreadable', e.message); } }
    return P.texts[name] || '';
  }
  function isEdited(name) {
    if (!S) return false;
    if (name === S.basinFile && S.blocks) return JSON.stringify(S.blocks.map(b => b.props)) !== S.original;
    if (name === S.controlFile && S.ctlBlocks) return JSON.stringify(S.ctlBlocks.map(b => b.props)) !== S.ctlOriginal;
    return false;
  }
  function renderFile() {
    if (!P) return;
    const names = [...Object.keys(P.texts).filter(n => VIEW_EXT.test(n)), ...P.dssNames];
    if (!names.includes(curFile)) curFile = names[0];
    $('tabs').innerHTML = names.map(n => `<button class="tab" role="tab" aria-selected="${n === curFile}" data-f="${esc(n)}">${esc(n)}${isEdited(n) ? '<span class="dot"></span>' : ''}</button>`).join('');
    const isDss = /\.dss$/i.test(curFile || '');
    $('file-desc').textContent = isDss ? t('fDss') : (isEdited(curFile) ? t('fEdited') : t('fAsLoaded'));
    $('download').disabled = isDss;
    $('file').innerHTML = esc(fileText(curFile)).split('\n').map(l => {
      const m = /^(\s*)([^:]+):(.*)$/.exec(l);
      if (!m || isDss) return l;
      return m[1] ? `${m[1]}<span class="k">${m[2]}</span>:${m[3]}` : `<span class="b">${m[2]}:${m[3]}</span>`;
    }).join('\n');
  }
  $('tabs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-f]'); if (b) { curFile = b.dataset.f; renderFile(); } });
  $('copy').addEventListener('click', () => {
    const done = () => { $('copy').textContent = t('copied'); setTimeout(() => { $('copy').textContent = t('copy'); }, 1500); };
    const fallback = () => { const r = document.createRange(); r.selectNodeContents($('file')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); $('copy').textContent = t('pressCopy'); };
    try { navigator.clipboard.writeText(fileText(curFile)).then(done, fallback); } catch (_) { fallback(); }
  });
  $('download').addEventListener('click', () => {
    const blob = new Blob([fileText(curFile).replace(/\n/g, '\r\n')], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = curFile; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('run').addEventListener('click', () => { if (!S) return; $('runlog').textContent = t('running'); setTimeout(runModel, 10); });
  $('reset').addEventListener('click', () => {
    if (!S) return;
    S.blocks = H.parseHms(P.texts[S.basinFile]);
    if (S.controlFile) S.ctlBlocks = H.parseHms(P.texts[S.controlFile]);
    P.rain = {}; P.rainScale = 1; P.flow = {}; P.derive = JSON.parse(JSON.stringify(P.deriveDefault || {}));
    renderControlFields(); renderParams(); renderNet(); markChanged();
    $('runlog').innerHTML += ` · ${esc(t('resetDone'))}`;
    if (HOOK.reset) HOOK.reset();
  });

  // ---------- default project ----------
  applyStatic();
  // sample projects in data/<id>/, listed in data/projects.json
  let SAMPLES = [];
  function renderProjects() {
    const sel = $('sel-proj'), cur = P && P.sample;
    let h = SAMPLES.map(x => `<option value="${esc(x.id)}"${x.id === cur ? ' selected' : ''}>${esc(x.name)}</option>`).join('');
    if (CLOUD.list.length) h += `<optgroup label="${esc(CLOUD.label || '☁')}">` + CLOUD.list.map(x => `<option value="cloud:${esc(x.id)}"${P && P.cloud === x.id ? ' selected' : ''}>☁ ${esc(x.name)}</option>`).join('') + '</optgroup>';
    if (P && !cur && !P.cloud) h = `<option value="" selected>${esc(t('uploaded', P.name || t('project')))}</option>` + h;
    sel.innerHTML = h || `<option>${esc(P && P.name || '—')}</option>`;
  }
  // projects saved online (cloud.js fills the list and loads them)
  const CLOUD = { list: [], label: '', load: null };
  async function loadSample(id, remember = true) {
    const x = SAMPLES.find(s => s.id === id) || SAMPLES[0];
    if (!x) return;
    $('runlog').textContent = t('loadingDefault', x.name);
    try {
      const files = await Promise.all(x.files.map(async (n) => {
        const r = await fetch(`data/${x.id}/${encodeURIComponent(n)}`);
        if (!r.ok) throw new Error(t('loadFail', n, r.status));
        return /\.(dss|sqlite)$/i.test(n) ? { name: n, buf: await r.arrayBuffer() } : { name: n, text: await r.text() };
      }));
      openProject(files, x.gageDerive);
      if (P) { P.sample = x.id; renderProjects(); }
      if (remember) store.set('hms-project', x.id);
      return !!P;
    } catch (e) {
      $('runlog').textContent = '';
      showError(t('defaultFail', e.message));
      return false;
    }
  }
  $('sel-proj').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v.startsWith('cloud:')) { if (CLOUD.load) CLOUD.load(v.slice(6)); }
    else if (v) loadSample(v);
  });
  async function loadSampleList() {
    try {
      const r = await fetch('data/projects.json');
      if (!r.ok) throw new Error(t('loadFail', 'projects.json', r.status));
      SAMPLES = await r.json();
      return true;
    } catch (e) {
      $('runlog').textContent = '';
      showError(t('defaultFail', e.message));
      return false;
    }
  }

  // a page that sets window.IWASAM before this script drives the app itself (see live.js)
  if (window.IWASAM) {
    window.IWASAM.start({
      H, $, esc, t, I18N, HOOK, fAuto, parseWhen,
      get LANG() { return LANG; }, get P() { return P; }, get S() { return S; }, get OUT() { return OUT; }, get selected() { return selected; },
      loadSampleList, loadSample, pickRun, runModel, showError, renderAll, renderStatus, renderControlFields, renderSelected,
      // set the run window without marking the inputs as edited by hand
      setWindow(start, end, dt) { H.setControl(S.ctlBlocks[0], start, end, dt); renderControlFields(); },
    });
    return;
  }
  // cloud.js (sign-in and online projects) works through this
  window.HMS_APP = {
    t, esc, showError, renderProjects,
    get LANG() { return LANG; }, get P() { return P; },
    // files of the current project as they stand now, edited basin/control included
    files() {
      if (!P) return [];
      return [...Object.keys(P.texts).map(name => ({ name, text: fileText(name) })), ...P.dssNames.map(name => ({ name, buf: P.dssBufs[lc(name)] }))];
    },
    open(files, derive, cloudId) {
      openProject(files, derive);
      if (P) { P.cloud = cloudId; renderProjects(); }
      return !!P;
    },
    setCloud(list, label) { CLOUD.list = list; CLOUD.label = label; renderProjects(); },
    onCloudLoad(fn) { CLOUD.load = fn; },
    onLang(fn) { HOOK.lang = fn; },
  };
  (async function boot() {
    $('runlog').textContent = t('loadingDefault', '…');
    if (!await loadSampleList()) return;
    renderProjects();
    const want = (location.hash.match(/^#p=([\w-]+)/) || [])[1] || store.get('hms-project');
    loadSample(SAMPLES.some(x => x.id === want) ? want : 'vara1');
  })();
})();
