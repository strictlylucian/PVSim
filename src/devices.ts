import {z} from 'zod'
export const appliance=z.object({id:z.string().min(1),name:z.string().trim().min(1).max(45),watts:z.number().min(1).max(50000),hours:z.number().min(.01).max(24),qty:z.number().int().min(0).max(99)})
export type Device=z.infer<typeof appliance>
const defaults:[string,string,number,number,number][]=[
 ['fridge','Fridge freezer',120,7,1],['washer','Washing machine',750,.7,1],['dryer','Tumble dryer',1800,.6,1],
 ['dish','Dishwasher',1200,.85,1],['oven','Electric oven',2200,.6,1],['kettle','Kettle',2800,.12,1],
 ['tv','Television',100,4,2],['bulb','LED light',9,5,12],['laptop','Laptop',60,7,2],
 ['pc','Desktop PC',250,5,1],['wifi','Wi-Fi router',12,24,1],['phone','Phone charger',12,2,3],
 ['water','Water heater',3000,1,1],['ac','Air conditioner',1100,3,0],['car','EV charger',7000,1,0],
 ['heat','Heat pump',1800,4,0],['fan','Fan',60,5,0],['game','Game console',160,2,0]
]
export const catalog=defaults.map(([id,name,watts,hours,qty])=>({id,name,watts,hours,qty}))
export const daily=(d:Device)=>d.watts*d.hours*d.qty/1000
export const annual=(devices:Device[])=>devices.reduce((a,d)=>a+daily(d)*365,0)
export const quantity=(devices:Device[])=>devices.reduce((a,d)=>a+d.qty,0)
