import {z} from 'zod'

const price=z.number().min(0).max(500000)
const alternative=z.object({
 name:z.string().trim().min(1).max(32),count:z.number().int().min(1).max(5000),
 batteries:z.union([z.literal(1),z.literal(2)]),cost:price
})
const rates=z.object({
 panel:price,battery:price,hardware:price,installation:price,extra:price,extraLabel:z.string().max(48),discount:price
})
export const proposalSchema=z.object({
 customer:z.string().max(70),business:z.string().max(64),contact:z.string().max(96),reference:z.string().max(36),
 until:z.union([z.literal(''),z.iso.date()]),scope:z.string().max(360),next:z.string().max(280),
 rates:rates.optional(),basis:z.string().max(250).optional(),options:z.array(alternative).max(2)
})
export type Proposal=z.infer<typeof proposalSchema>
export type Alternative=z.infer<typeof alternative>
export type Rates=z.infer<typeof rates>
export const emptyProposal:Proposal={customer:'',business:'',contact:'',reference:'',until:'',scope:'',next:'',options:[]}

// Allowlist the reusable parts of a seller's quote. Discounts and extras are site-specific.
export function installerTemplate(source:Proposal,includeRates:boolean):Proposal{
 const {business,contact,rates}=source
 return {...emptyProposal,business,contact,rates:includeRates&&rates?
  {...rates,discount:0,extra:0,extraLabel:''}:undefined}
}
