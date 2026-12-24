import {IGeneric} from './auth.types'
import {IUpcomingData} from './upcoming.types'

export interface ITopTenContent extends IUpcomingData {
  topTenRank: number
  availabilityStatus?: 'available' | 'processing' | 'unavailable'
  availabilityReason?: string
  availableOnHome?: boolean
}

export interface ITopTenResponse extends IGeneric {
  data: ITopTenContent[]
}
