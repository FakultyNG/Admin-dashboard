import { ImageProps } from "@/app/plans/ClientComponent";
import { IGeneric } from "./auth.types";
import { IContentProcessingStatus } from "./media.types";

export interface ContentData {
  title: string;
  pg: string;
  primaryColor: string;
  releasedDate: string;
  category: string[];
  genre: string[];
  cast?: string[];
  description?: string;
  runtime?: string;
  defaultRating: string;
  expiryDate: string;
  vidClass: string;
  isReeplayOriginal?: boolean;
  format?: "standard" | "vertical" | "short-film";
  videoLink?: string;
  trailerLink?: string;
  removeTrailer?: boolean;
  removeVideo?: boolean;
  videoUploadId?: string;
  trailerUploadId?: string;
  artistName?: string;
  draft?: boolean;
  active?: boolean;
  showCardDetails?: boolean;
  licensorEmail?: string | null;
  ownerReportEnabled?: boolean;
  ownerReportFrequency?: "daily" | "weekly" | "monthly";
  ownerReportTimezone?: string;
}

export interface ContentFormData {
  landscapePoster: ImageProps;
  portraitPoster: ImageProps;
  cardPortraitPoster?: ImageProps | null;
  trailer?: ImageProps | null;
  video?: ImageProps | null;
  data: ContentData;
}

export interface ISeasonResponse extends IGeneric {
  data: ISeasonData[];
}

export interface ISeasonMutationResponse extends IGeneric {
  data: ISeasonData;
}

export interface ISeasonData {
  _id: string;
  admin: string;
  video: string;
  serial_number: number;
  description?: string | null;
  episodes: IEpisodeData[];
  viewsCount: number;
}

export interface IEpisodeData {
  _id: string;
  admin: string;
  season: string;
  episodeNumber: number;
  title: string;
  description?: string;
  video?: string | null;
  trailer?: string | null;
  isVideoReady?: boolean;
  isTrailerReady?: boolean;
  videoUploadId?: string;
  trailerUploadId?: string;
  videoStatus?: "pending" | "processing" | "ready" | "failed";
  videoError?: string | null;
  trailerStatus?: "pending" | "processing" | "ready" | "failed";
  trailerError?: string | null;
  draft?: boolean;
  recapStartSeconds?: number;
  recapEndSeconds?: number;
  introStartSeconds?: number;
  introEndSeconds?: number;
}

export interface IEpisodeMutationResponse extends IGeneric {
  data: IEpisodeData;
}

export interface ISubtitleResponse extends IGeneric {
  data: ISubtitleData[];
}

export interface IContentMutationResponse extends IGeneric {
  data: {
    _id: string;
  };
}

export interface IContentProcessingResponse extends IGeneric {
  data: IContentProcessingStatus;
}

export interface ISubtitleData {
  language: string;
  src: string;
  _id: string;
}
