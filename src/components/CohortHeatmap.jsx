import React, {useMemo} from 'react'
import defaultData from '../data/f_date.json'

function periodSortKey(p){
  if(p==='N') return 0
  const m = p.match(/N\+(0*)(\d+)/)
  if(m) return parseInt(m[2],10)
  const m2 = p.match(/N\+(\d+)/)
  return m2? parseInt(m2[1],10) : 999
}

function fmt(n){ return n.toLocaleString() }

function colorFor(value, min, max){
  if(max<=min) return 'hsl(0,70%,92%)'
  const ratio = (value - min) / (max - min)
  const L = 92 - Math.round(ratio * 36) // 92 (light) -> 56 (dark)
  return `hsl(0,70%,${L}%)`
}

export default function CohortHeatmap({data}){
  const rows = useMemo(()=>{
    const src = data || defaultData
    const datesSet = new Set()
    const periodsSet = new Set()
    const map = {}
    src.forEach(r=>{
      // date assumed yyyy-mm-dd already
      const d = r.date
      const p = r.period
      const v = Number(r.sl_ussd||0)
      datesSet.add(d); periodsSet.add(p)
      map[d] = map[d] || {}
      map[d][p] = v
    })

    const dates = Array.from(datesSet).sort()
    const periods = Array.from(periodsSet).sort((a,b)=> periodSortKey(a)-periodSortKey(b))

    let min = Infinity, max = -Infinity
    dates.forEach(d=>{
      periods.forEach(p=>{
        const v = map[d]?.[p] || 0
        if(v<min) min = v
        if(v>max) max = v
      })
    })
    if(min===Infinity) min=0

    return {dates, periods, map, min, max}
  },[data])

  return (
    <div className="card p-4 mt-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-medium">Hành vi tiếp tục vào USSD của 100K TB chặn 02/04</h3>
        <div className="text-sm text-slate-500">Màu: đậm đỏ = giá trị lớn</div>
      </div>

      <div className="overflow-auto">
        <div style={{minWidth: Math.max(600, rows.periods.length * 80)}} className="inline-block">
          <div className="grid" style={{gridTemplateColumns: `120px repeat(${rows.periods.length}, 80px)`}}>
            <div className="p-2 font-semibold">Ngày</div>
            {rows.periods.map(p=> (
              <div key={p} className="p-2 text-center font-semibold" title={p}>{p}</div>
            ))}

            {rows.dates.map(d=> (
              <React.Fragment key={d}>
                <div className="p-2 border-t text-sm" style={{borderColor:'#e6e7eb'}}>{d}</div>
                {rows.periods.map(p=>{
                  const v = rows.map[d]?.[p] || 0
                  const bg = colorFor(v, rows.min, rows.max)
                  const textColor = (v===0)? '#6b7280' : ( ( (rows.max>rows.min) && ((v-rows.min)/(rows.max-rows.min))>0.6) ? '#fff' : '#111827')
                  return (
                    <div key={p} className="p-2 text-center border-t" style={{background:bg,borderColor:'#e6e7eb', color:textColor}} title={`${d} ${p}: ${v}`}>
                      <div className="text-sm font-medium">{v? fmt(v) : '-'}</div>
                    </div>
                  )
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
