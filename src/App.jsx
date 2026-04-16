import React, {useMemo, useState, useEffect} from 'react'
import { motion } from 'framer-motion'
import { Line, LineChart, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LabelList } from 'recharts'
import data100k from './data/data_100k.json'
import data200k from './data/data_200k.json'
import data46k from './data/data_46k.json'
import CohortHeatmap from './components/CohortHeatmap'

const DATASETS = {
  '100k': {label: 'Tập 100K (02/04)', data: data100k},
  '200k': {label: 'Tập 200K (13/04)', data: data200k},
  '46k': {label: 'tập 46K xã thử nghiệm (14/04)', data: data46k}
}

const COLORS = ['#ef4444','#fb923c','#f97316','#60a5fa','#34d399']

const RADIAN = Math.PI / 180

function RenderLineLabel(props){
  const {x, y, value} = props
  if(!value) return null
  const txt = String(value)
  const width = Math.max(28, txt.length * 6 + 8)
  const rx = x - width/2
  const ry = y - 20
  return (
    <g>
      <rect x={rx} y={ry} width={width} height={16} rx={4} fill="rgba(255,255,255,0.92)" stroke="rgba(0,0,0,0.06)" />
      <text x={x} y={ry + 12} textAnchor="middle" fontSize={10} fill="#111">{txt}</text>
    </g>
  )
}

function PieInnerLabel({cx, cy, midAngle, innerRadius, outerRadius, percent, name}){
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  const txt = `${name} ${(percent*100).toFixed(1)}%`
  const fill = percent > 0.18 ? '#fff' : '#111827'
  return (
    <text x={x} y={y} fill={fill} fontSize={10} textAnchor="middle">{txt}</text>
  )
}

// Render pie label outside the outer radius but keep it compact to stay inside the card
function PieOuterLabel({cx, cy, midAngle, outerRadius, percent, name, index}){
  const offset = 18
  const radius = outerRadius + offset
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  const txt = `${name} ${(percent*100).toFixed(1)}%`
  const short = txt.length > 18 ? txt.slice(0,16) + '…' : txt
  const fill = percent > 0.18 ? '#111827' : '#111827'
  return (
    <g>
      <rect x={x - 36} y={y - 10} width={72} height={18} rx={6} fill="rgba(255,255,255,0.96)" stroke="rgba(0,0,0,0.06)" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={11} fill={fill}>{short}</text>
    </g>
  )
}

function formatK(v){
  if(v>=1000) return (v/1000).toFixed(1) + 'K'
  return v.toLocaleString()
}

function KPI({def, row}){
  const val = (row && row[def.key]) || 0
  // percent for dh: sltb_dh / sltb
  let pct=0
  if(def.type==='dh'){
    const denom = row?.sltb || 0
    pct = denom? (val/denom*100) : 0
  } else if(def.type==='mua'){
    const denom = row?.["sltb_dh_"+def.prefix] || 0
    pct = denom? (val/denom*100) : 0
  }

  return (
    <motion.div layout whileHover={{scale:1.02}} className="min-w-[220px] card p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="text-sm text-slate-500">{def.label}</div>
          <div className="text-2xl kpi-value">{formatK(val)}</div>
        </div>
        <div className="flex items-center justify-center rounded-full w-10 h-10" style={{background:def.color}}>
          <div style={{color:'#fff'}} dangerouslySetInnerHTML={{__html: def.iconSvg}} />
        </div>
      </div>
      <div className="mt-3">
        <div className="flex items-center justify-start text-xs text-slate-500">
          <div className="mr-2">{def.type!=='base' ? `${pct.toFixed(1)}%` : ''}</div>
        </div>
        <div className="relative w-full bg-slate-100 h-2 rounded mt-2 overflow-hidden" aria-hidden>
          <motion.div initial={{width:0}} animate={{width: Math.min(100,Math.max(0,pct)) + '%'}} transition={{duration:0.6}} className="h-2 rounded bg-gradient-to-r from-[var(--brand-red)] to-[#fb7185]" />
        </div>
      </div>
    </motion.div>
  )
}

export default function App(){
  const [datasetKey, setDatasetKey] = useState('100k')
  const [currentData, setCurrentData] = useState(DATASETS[datasetKey].data)
  const [selectedDate, setSelectedDate] = useState(currentData[currentData.length-1].date)
  const [prefix, setPrefix] = useState('098')
  const [donutPrefix, setDonutPrefix] = useState('098')

  useEffect(()=>{
    setCurrentData(DATASETS[datasetKey].data)
  },[datasetKey])

  useEffect(()=>{
    setSelectedDate(currentData[currentData.length-1].date)
  },[currentData])

  // keep donut selection in sync by default when prefix changes
  useEffect(()=>{
    setDonutPrefix(prefix)
  },[prefix])

  const row = useMemo(()=> currentData.find(r=>r.date===selectedDate) || currentData[currentData.length-1], [currentData, selectedDate])
  const idx = currentData.findIndex(r=>r.date===selectedDate)
  const prevRow = idx>0? currentData[idx-1] : null

  // prepare line data: convert date to dd/mm for x axis label
  const rawDh = currentData.map(d=> d['sltb_dh_'+prefix] || 0)
  const rawMua = currentData.map(d=> d['sltb_mua_'+prefix] || 0)

  function importantIndices(arr, maxLabels=5){
    const idxs = new Set()
    if(arr.length>0){ idxs.add(0); idxs.add(arr.length-1) }
    const changes = []
    for(let i=1;i<arr.length;i++){
      const prev = arr[i-1]||0; const cur = arr[i]||0
      const rel = prev? Math.abs((cur-prev)/prev) : 0
      const abs = Math.abs(cur-prev)
      if(rel>0.08 || abs>200) { // more sensitive but will be pruned by maxLabels
        idxs.add(i)
      }
      changes.push({i, score: Math.abs(cur-prev)})
    }

    // if too many indices, pick top changes up to maxLabels
    let arrIdx = Array.from(idxs)
    if(arrIdx.length > maxLabels){
      // prioritize first and last, then largest absolute changes
      const important = new Set([0, arr.length-1])
      changes.sort((a,b)=>b.score-a.score)
      for(let j=0;j<changes.length && important.size<maxLabels;j++) important.add(changes[j].i)
      arrIdx = Array.from(important)
    }
    return arrIdx
  }

  const dhImportant = importantIndices(rawDh, 4)
  const muaImportant = importantIndices(rawMua, 4)

  const lineData = currentData.map((d,i)=>({
    date: d.date,
    dateLabel: d.date.split('-').slice(1).reverse().join('/'), // yyyy-mm-dd -> dd/mm
    dh: rawDh[i],
    mua: rawMua[i],
    dhLabel: dhImportant.includes(i)? formatK(rawDh[i]) : '',
    muaLabel: muaImportant.includes(i)? formatK(rawMua[i]) : ''
  }))

  // donut for prefix (098 maps to 098-109-191 grouping)
  const donutValues = useMemo(()=>{
    const p = donutPrefix
    if(p==='098'){
      const a = row?.sltb_mua_191_098 || 0
      const b = row?.sltb_mua_myviettel_098 || 0
      const total = row?.sltb_mua_098 || (a+b)
      const other = Math.max(0, total - (a+b))
      return [ {name:'191', value:a}, {name:'MyViettel', value:b}, {name:'Khác', value:other} ]
    } else if(p==='101'){
      const a = row?.sltb_mua_191_101 || 0
      const b = row?.sltb_mua_myviettel_101 || 0
      const total = row?.sltb_mua_101 || (a+b)
      const other = Math.max(0, total - (a+b))
      return [ {name:'191', value:a}, {name:'MyViettel', value:b}, {name:'Khác', value:other} ]
    }
    return []
  },[donutPrefix,row])

  // navigation (điều hướng) count for selected prefix
  const navCount = useMemo(()=> row?.['sltb_dh_'+prefix] || 0, [row, prefix])

  return (
    <div className="max-w-7xl mx-auto p-6">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold text-[var(--brand-red)]">DASHBOARD ĐÁNH GIÁ HIỆU QUẢ CHUYỂN DỊCH USSD</h1>
        <div className="text-sm text-slate-500 mt-1">{DATASETS[datasetKey].label}</div>
      </header>

      <div className="card p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <select value={datasetKey} onChange={e=>setDatasetKey(e.target.value)} className="border rounded px-2 py-1">
              <option value="100k">Tập 100K (02/04)</option>
              <option value="200k">Tập 200K (13/04)</option>
              <option value="46k">Tập 46K (14/04)</option>
            </select>

            <select value={selectedDate} onChange={e=>setSelectedDate(e.target.value)} className="border rounded px-2 py-1">
              {currentData.map(d=> <option key={d.date} value={d.date}>{d.date}</option>)}
            </select>
          </div>
          <div className="text-sm text-slate-500">Tập dữ liệu: {DATASETS[datasetKey].label}</div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div className="flex gap-3">
            {[{
              key:'sltb', label:'Tổng SLTB thử nghiệm', type:'base', iconSvg:'<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6M9 16h6M9 8h6M7 4h10a1 1 0 011 1v14a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg>'
            }].concat([]).map((d,i)=>null)}
            { /* Render KPIs using our KPI component for consistency */ }
            <KPI def={{key:'sltb', label:'SLTB dừng thử nghiệm', type:'base', iconSvg:`<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6M9 16h6M9 8h6M7 4h10a1 1 0 011 1v14a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg>`}} row={row} prevRow={prevRow} />
            <KPI def={{key:'sltb_dh_098', label:'TB vào 098-109-191 được điều hướng', type:'dh', prefix:'098', iconSvg:`<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V8M7 19V8"/></svg>`}} row={row} prevRow={prevRow} />
            <KPI def={{key:'sltb_mua_098', label:'TB vào 098-109-191 đã chuyển dịch', type:'mua', prefix:'098', iconSvg:`<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.2 6.4A1 1 0 007 21h10a1 1 0 001-1V13M16 17a1 1 0 11-2 0 1 1 0 012 0z"/></svg>`}} row={row} prevRow={prevRow} />
            <KPI def={{key:'sltb_dh_101', label:'TB vào 101 được điều hướng', type:'dh', prefix:'101', iconSvg:`<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3M5 11h14M5 19h14M7 15v4m10-4v4"/></svg>`}} row={row} prevRow={prevRow} />
            <KPI def={{key:'sltb_mua_101', label:'TB vào 101 đã chuyển dịch', type:'mua', prefix:'101', iconSvg:`<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h18v4H3V3zM7 7v13M17 7v13"/></svg>`}} row={row} prevRow={prevRow} />
            <KPI def={{key:'sltb_dh_102', label:'TB vào 102 được điều hướng', type:'dh', prefix:'102', iconSvg:`<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 2l4 7H8l4-7zM6 11h12l-1 9H7l-1-9z"/></svg>`}} row={row} prevRow={prevRow} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <div className="lg:col-span-2 card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-medium">Xu hướng điều hướng & chuyển dịch hàng ngày</h3>
            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-500">Đầu số</label>
              <select value={prefix} onChange={e=>setPrefix(e.target.value)} className="border rounded px-2 py-1">
                <option value="098">098-109-191</option>
                <option value="101">101</option>
                <option value="102">102</option>
              </select>
            </div>
          </div>

          <div style={{height:320}}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{left:8,right:8,top:56,bottom:8}}>
                <XAxis dataKey="dateLabel" tick={{fontSize:12}} />
                <YAxis tickFormatter={(v)=> v>=1000? (v/1000).toFixed(1)+'K' : v} />
                <Tooltip formatter={(value)=> value.toLocaleString()} />
                <Legend verticalAlign="top" align="center" />
                  <Line name="Điều hướng" type="monotone" dataKey="dh" stroke="#ef4444" strokeWidth={2} dot={{r:3}} isAnimationActive={true} animationDuration={900}>
                    <LabelList dataKey="dhLabel" content={RenderLineLabel} />
                  </Line>
                  <Line name="Chuyển dịch" type="monotone" dataKey="mua" stroke="#60a5fa" strokeWidth={2} dot={{r:3}} isAnimationActive={true} animationDuration={900}>
                    <LabelList dataKey="muaLabel" content={RenderLineLabel} />
                  </Line>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-lg font-medium">Tỉ lệ TB sử dụng các kênh điều hướng</h3>
          <div className="mt-2 mb-3">
            <div className="flex items-center gap-2">
              <button onClick={()=>setDonutPrefix('098')} className={`px-3 py-1 rounded-md text-sm border ${donutPrefix==='098' ? 'bg-white text-[var(--brand-red)] border-[var(--brand-red)]' : 'bg-white text-slate-700'}`}>
                098-109-191
              </button>
              <button onClick={()=>setDonutPrefix('101')} className={`px-3 py-1 rounded-md text-sm border ${donutPrefix==='101' ? 'bg-[var(--brand-red)] text-white border-[var(--brand-red)]' : 'bg-white text-slate-700'}`}>
                101
              </button>
            </div>
          </div>

          <div style={{height:220}}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie key={donutPrefix} data={donutValues} dataKey="value" innerRadius={50} outerRadius={72} paddingAngle={4} isAnimationActive={true} animationDuration={600} labelLine={true} label={PieOuterLabel}>
                  {donutValues.map((entry, idx) => (
                    <Cell key={`c-${idx}`} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value)=> value.toLocaleString()} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 text-sm">
            <div className="text-sm text-slate-600 mb-2">Số điều hướng: <span className="font-medium">{navCount.toLocaleString()}</span></div>
            {(() => {
              const total = donutValues.reduce((s,it)=>s+it.value,0) || 1
              return donutValues.map((it,idx)=> (
                <div key={it.name} className="flex items-center gap-3 mb-1">
                  <div className="w-3 h-3 rounded" style={{background:COLORS[idx % COLORS.length]}} />
                  <div className="flex-1">{it.name}</div>
                  <div className="text-slate-600">{it.value.toLocaleString()} • {(it.value/total*100).toFixed(1)}%</div>
                </div>
              ))
            })()}
          </div>
        </div>
      </div>

      <CohortHeatmap />

    </div>
  )
}

