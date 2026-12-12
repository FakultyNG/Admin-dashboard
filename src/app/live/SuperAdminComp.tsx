import {
  createLive,
  deleteLive,
  getFetchChannels,
  getFetchEvents,
  getFetchPodcast,
  getFetchSport,
  getFetchTVShows,
  useGetChannelsQuery,
  useGetEventsQuery,
  useGetPodcastQuery,
  useGetSportQuery,
  useGetTVShowsQuery,
  updateLiveActive,
} from "@/api/liveSlice";
import {
  sendOwnerReport,
  updateOwnerReportSettings,
} from "@/api/contentOwnerReports";
import { roboto_400, roboto_500 } from "@/config/fonts";
import Lottie from "lottie-react";
import Image from "next/image";
import SafeImage from "@/components/SafeImage";
import PosterUploadGuide from "@/components/PosterUploadGuide";
import { RowCheckbox, SelectAllCheckbox } from "@/components/BulkSelect";
import React, { useEffect, useState } from "react";
import LoadingSpinner from "@/config/lottie/loading.json";
import { toast } from "react-toastify";
import { LIVE_TH } from "@/config/data/live";
import {
  ICreateLiveData,
  IEventData,
  IEventResponse,
} from "@/types/api/live.types";
import {
  AppButton,
  CustomInput,
  SelectInputForm,
} from "@/components/AppLayout";
import ReactPlayer from "react-player";
import { formatAmount } from "@/utilities/formatAmount";
import {
  calculateEventDurationHours,
  calculateRemainingEventHours,
  getDates,
  trimIsoToMinutes,
} from "@/utilities/dateUtilities";
import { useEventEstimateMutation } from "@/api/extra.api";
import { truncateText } from "@/utilities/textUtils";
import { ImageProps } from "../plans/ClientComponent";
import { ICategory } from "@/types/api/category.types";
import { useGetCategoryQuery } from "@/api/categorySlice";
import Link from "next/link";
import { searchClient } from "@/api/clientSlice";
import { IClientsData } from "@/types/api/clients.types";
import {
  ADMIN_LIST_PAGE_SIZE,
  ListPagination,
} from "@/components/ListPagination";

const TABS = ["Channels", "Events", "Tv Shows", "Podcasts", "Sports"];
const LIVE_CATEGORY_LOCATION_BY_TAB: Record<string, string> = {
  channels: "Live/Channels",
  events: "Live/Events",
  "tv shows": "Live/Tv Shows",
  podcasts: "Live/Podcast",
  sports: "Live/Sports",
};

interface IFile extends ImageProps {
  file?: File;
}

function SuperAdminComp() {
  const [stage, setStage] = useState<string>("main");
  const [tab, setTab] = useState<string>("channels");
  const [liveTable, setTable] = useState<IEventData[]>([]);
  const [liveTableFiltered, setFilteredTable] = useState<IEventData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loading_B, setLoading_B] = useState<boolean>(false);
  const [loading_C, setLoading_C] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>("");
  const [pg, setPg] = useState<number>(1);
  const isEVENT = tab.toLowerCase() === "events";
  const isTVSHOW = tab.toLowerCase() === "tv shows";
  const isChannel = tab.toLowerCase() === "channels";
  const isPodcast = tab.toLowerCase() === "podcasts";
  const [isPaymentActive, setIsPaymentActive] = useState<boolean>(false);
  const [currency, setCurrency] = useState<string>("NGN");
  const [amount, setAmount] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [eventEstimatedPrice, setEventEstimatedPrice] = useState<number>(0);
  const [eventHours, setEventHours] = useState<string>("0");
  const [searchParams, setSearchParams] = useState<string>("");
  const [selectedEvent, setEvent] = useState<IEventData | null>(null);
  const [catText, setCatText] = useState("");
  const [items, setItems] = useState<string[]>([]);
  const [details, setDetails] = useState(
    selectedEvent ? selectedEvent.description : "",
  );
  const [_class, setClass] = useState<string>(
    selectedEvent
      ? selectedEvent.vidClass === "exclusive"
        ? "premium"
        : selectedEvent.vidClass
      : "Select",
  );
  const [pg_M, setPG_] = useState<string>(
    selectedEvent ? selectedEvent.pg : "Select",
  );
  const [title, setTitle] = useState<string>(
    selectedEvent ? selectedEvent.title : "",
  );
  const [location, setLocation] = useState<string>(
    selectedEvent ? selectedEvent.location : "",
  );
  const [isActive, setActive] = useState<boolean>(
    selectedEvent ? selectedEvent.active : false,
  );
  const [addToUpcoming, setAddToUpcoming] = useState<boolean>(true);
  const [coverImage, setCoverImage] = useState<IFile | null>(null);
  const [videoTrailer, setVideoTrailer] = useState<IFile | null>(null);
  const [image, setImage] = useState<IFile | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [cat_List, setCat_List] = useState<ICategory[]>([]);
  const [cat_Placeholder, setCat_Placeholder] = useState<string>("");
  const [searchClientParams, setSearchClient] = useState<string>("");
  const [clientList, setClientList] = useState<IClientsData[]>([]);
  const [client, setClient] = useState<IClientsData | null>(null);
  const [startDate, setStartDate] = useState(() =>
    trimIsoToMinutes(new Date().toISOString()),
  );
  const [licensorEmail, setLicensorEmail] = useState("");
  const [ownerReportEnabled, setOwnerReportEnabled] = useState(false);
  const [ownerReportFrequency, setOwnerReportFrequency] = useState<
    "daily" | "weekly" | "monthly"
  >("weekly");
  const [ownerReportTimezone, setOwnerReportTimezone] =
    useState("Africa/Lagos");
  const [sendOwnerReportAfterSave, setSendOwnerReportAfterSave] =
    useState(false);
  const [sendingOwnerReport, setSendingOwnerReport] = useState(false);

  const maxLength = 200;
  const {
    data: allEvents,
    refetch,
    error,
    isSuccess,
    isLoading,
  } = useGetEventsQuery({ limit: ADMIN_LIST_PAGE_SIZE, page: pg }, {});
  const { data: allChannels } = useGetChannelsQuery(
    { limit: ADMIN_LIST_PAGE_SIZE, page: pg },
    {},
  );
  const { data: allTVShows } = useGetTVShowsQuery(
    { limit: ADMIN_LIST_PAGE_SIZE, page: pg },
    {},
  );
  const { data: allPodcast } = useGetPodcastQuery(
    { limit: ADMIN_LIST_PAGE_SIZE, page: pg },
    {},
  );
  const { data: allSport } = useGetSportQuery(
    { limit: ADMIN_LIST_PAGE_SIZE, page: pg },
    {},
  );
  const { data: categories, isSuccess: isSuccess_C } = useGetCategoryQuery(
    undefined,
    {},
  );

  const [handleEstimate, { isLoading: isEstimatedLoading }] =
    useEventEstimateMutation();

  function handleLiveList(data: IEventResponse | undefined) {
    if (!data) return;
    const liveList = data.data;
    setTable(liveList);
    setFilteredTable(liveList);
  }

  function handleSearchfilter(value: string) {
    setSearchParams(value);
    const query = value.trim().toLowerCase();
    setFilteredTable(
      query
        ? liveTable.filter((item) =>
            [item.title, item.description, item.type, item.location].some(
              (field) => field?.toLowerCase().includes(query),
            ),
          )
        : liveTable,
    );
  }

  async function handleSearch(value: string) {
    setSearchClient(value);
    if (value === "") setClientList([]);
    try {
      setLoading_C(true);
      const res = await searchClient({ value });
      if (res.ok && res.data) {
        setClientList(res.data.data);
      }
    } catch (error) {
      toast("Opps! couldn't find client!", { type: "error" });
    } finally {
      setLoading_C(false);
    }
  }

  const handleInputChange = (value: string) => {
    if (value === "") return;
    if (!selectedCategories.includes(value))
      setSelectedCategories([value, ...selectedCategories]);

    setCat_Placeholder("");
  };

  async function handleRefreshLive(query?: number) {
    try {
      setLoading(true);
      const res =
        tab === "channels"
          ? await getFetchChannels({
              limit: ADMIN_LIST_PAGE_SIZE,
              page: query ?? pg,
            })
          : tab === "events"
            ? await getFetchEvents({
                limit: ADMIN_LIST_PAGE_SIZE,
                page: query ?? pg,
              })
            : tab === "podcasts"
              ? await getFetchPodcast({
                  limit: ADMIN_LIST_PAGE_SIZE,
                  page: query ?? pg,
                })
              : tab === "sports"
                ? await getFetchSport({
                    limit: ADMIN_LIST_PAGE_SIZE,
                    page: query ?? pg,
                  })
                : await getFetchTVShows({
                    limit: ADMIN_LIST_PAGE_SIZE,
                    page: query ?? pg,
                  });
      if (res.ok && res.data) {
        handleLiveList(res.data);
      } else {
        toast(`${res.data?.message}`, { type: "error" });
      }
    } catch (error) {
      toast(`${error}`, { type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateLive() {
    const categoryIds = selectedCategories
      .map((name) => cat_List.find((category) => category.name === name)?._id)
      .filter((id): id is string => Boolean(id));
    const validationMessage = !client
      ? "Select a client."
      : !title.trim()
        ? "Enter a title."
        : !location.trim()
          ? "Enter a location."
          : _class === "Select"
            ? "Select a class."
            : pg_M === "Select"
              ? "Select a PG rating."
              : !details.trim()
                ? "Enter the live content details."
                : categoryIds.length === 0
                  ? "Select at least one category."
                  : !coverImage?.file
                    ? "Select a cover image."
                    : isChannel && !image?.file
                      ? "Select a channel logo."
                      : !isChannel && !videoTrailer?.file
                        ? "Select a video trailer."
                        : Number(eventHours) <= 0
                          ? "Enter a duration greater than zero."
                          : null;

    if (validationMessage) {
      setFormError(validationMessage);
      toast(validationMessage, { type: "error" });
      return;
    }
    if (!client) return;

    try {
      setFormError("");
      setLoading_B(true);
      const { end, start } = getDates(Number(eventHours), startDate);
      const formdata = new FormData();
      const data: ICreateLiveData = {
        clientId: client._id,
        title,
        location,
        description: details,
        expiry: end,
        pg: pg_M,
        vidClass: _class.toLowerCase(),
        type: tab.toLowerCase().slice(0, -1).trim().replace(" ", ""),
        start,
        subTitle: "subtitle",
        upcoming: addToUpcoming,

        category: categoryIds,
        licensorEmail: licensorEmail.trim() || null,
        ownerReportEnabled: ownerReportEnabled && Boolean(licensorEmail.trim()),
        ownerReportFrequency,
        ownerReportTimezone,
      };

      if (selectedEvent) {
        const settings = await updateOwnerReportSettings(
          "live",
          selectedEvent._id,
          {
            licensorEmail: licensorEmail.trim(),
            ownerReportEnabled:
              ownerReportEnabled && Boolean(licensorEmail.trim()),
            ownerReportFrequency,
            ownerReportTimezone,
          },
        );
        if (!settings.ok)
          throw new Error(
            settings.data?.message ||
              "Owner report settings could not be saved",
          );
        toast("Live content owner report settings updated", {
          type: "success",
        });
        setStage("main");
        setEvent(null);
        return;
      }

      if (coverImage && coverImage.file)
        formdata.append("coverPhoto", coverImage.file);
      if (videoTrailer && videoTrailer.file)
        formdata.append("previewVideo", videoTrailer.file);
      if (image && image.file) formdata.append("channelLogo", image.file);
      formdata.append("data", JSON.stringify(data));

      const res = await createLive(formdata);
      // console.log(res.data)
      if (res.ok && res.data) {
        if (sendOwnerReportAfterSave && licensorEmail.trim()) {
          setSendingOwnerReport(true);
          const report = await sendOwnerReport("live", res.data.data.liveId);
          setSendingOwnerReport(false);
          if (!report.ok)
            toast(
              report.data?.message ||
                "Live content was created, but the licensee report could not be sent.",
              { type: "warning" },
            );
          else toast("Licensee report link sent", { type: "success" });
          setSendOwnerReportAfterSave(false);
        }
        if (isActive) {
          const activeResponse = await updateLiveActive(
            res.data.data.liveId,
            true,
          );
          if (!activeResponse.ok) {
            throw new Error(
              activeResponse.data?.message ||
                "Live created but could not be activated",
            );
          }
        }
        toast(`${res.data.message}`, { type: "success" });
        setStage("main");
      } else {
        const message =
          res.data?.message || "Live content could not be created.";
        setFormError(message);
        toast(message, { type: "error" });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `${error}`;
      setFormError(message);
      toast(message, { type: "error" });
    } finally {
      setLoading_B(false);
      handleRefreshLive();
    }
  }

  function handleInput(e: React.ChangeEvent<HTMLInputElement>, type?: string) {
    const files = e.target.files;
    if (files) {
      if (type === "cover") {
        setCoverImage({
          name: files[0].name,
          url: URL.createObjectURL(files[0]),
          file: files[0],
        });
      } else if (type === "video") {
        setVideoTrailer({
          name: files[0].name,
          url: URL.createObjectURL(files[0]),
          file: files[0],
        });
      } else {
        setImage({
          name: files[0].name,
          url: URL.createObjectURL(files[0]),
          file: files[0],
        });
      }
    }
  }

  const handleGetEstimatedPrice = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const { end, start } = getDates(Number(e.target.value), startDate);
    setEventHours(e.target.value);

    const res = await handleEstimate({ end, start, currency: "NGN" }).unwrap();
    console.log(res);
    if (res.data) {
      setEventEstimatedPrice(res.data.estimated_cost);
    }
  };

  async function handleDelete(id: string) {
    setFilteredTable(liveTableFiltered.filter((live) => live._id !== id));
    setTable(liveTable.filter((live) => live._id !== id));
    const res = await deleteLive({ _id: id });
    if (
      res.ok &&
      res.data
      // && res.data.message.includes("deleted successfully")
    ) {
      toast("Live deleted successfully", { type: "info" });
      await handleRefreshLive();
    } else {
      toast("Opps! couldn't delete Live", { type: "info" });
      await handleRefreshLive();
    }
  }

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    if (newText.length <= maxLength) {
      setDetails(newText);
    }
  };

  function handleVideo(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    e.preventDefault();
    setIsPlaying(true);
  }

  function handleImage() {
    if (selectedEvent) {
      setCoverImage({
        name: truncateText(30, selectedEvent.coverPhoto),
        url: selectedEvent.coverPhoto,
      });

      if (selectedEvent.type === "channel") {
        if (selectedEvent.channelLogo)
          setImage({
            name: truncateText(30, selectedEvent.channelLogo),
            url: selectedEvent.channelLogo,
          });
      } else {
        setVideoTrailer({
          name: truncateText(30, selectedEvent.previewVideo),
          url: selectedEvent.previewVideo,
        });
      }

      setTitle(selectedEvent.title);
      setClass(
        selectedEvent.vidClass === "exclusive"
          ? "premium"
          : selectedEvent.vidClass,
      );
      setPG_(selectedEvent.pg);
      setLocation(selectedEvent.location);
      setActive(selectedEvent.active);
      setDetails(selectedEvent.description);
      setLicensorEmail(selectedEvent.licensorEmail ?? "");
      setOwnerReportEnabled(Boolean(selectedEvent.ownerReportEnabled));
      setOwnerReportFrequency(selectedEvent.ownerReportFrequency ?? "weekly");
      setOwnerReportTimezone(
        selectedEvent.ownerReportTimezone ?? "Africa/Lagos",
      );

      const hrs = calculateRemainingEventHours(selectedEvent.expiry);
      setEventHours(formatAmount(hrs.toString()));
    }
  }

  useEffect(() => {
    handleImage();
  }, [selectedEvent]);

  useEffect(() => {
    handleInputChange(cat_Placeholder);
  }, [cat_Placeholder]);

  useEffect(() => {
    if (categories) {
      const expectedLocation = LIVE_CATEGORY_LOCATION_BY_TAB[tab];
      const liveCategories = categories.data.filter(
        (x) => x.location === expectedLocation && x.active !== false,
      );
      setCat_List(liveCategories);
      setSelectedCategories((current) =>
        current.filter((name) =>
          liveCategories.some((category) => category.name === name),
        ),
      );
    }
  }, [categories, isSuccess_C, tab]);

  useEffect(() => {
    if (tab === "channels") handleLiveList(allChannels);
    if (tab === "events") handleLiveList(allEvents);
    if (tab === "tv shows") handleLiveList(allTVShows);
    if (tab === "podcasts") handleLiveList(allPodcast);
    if (tab === "sports") handleLiveList(allSport);
  }, [tab, allChannels, allTVShows, allPodcast, allSport, isSuccess]);

  switch (stage) {
    case "main":
      return (
        <div className="h-[calc(100%-58px)] min-h-fit relative">
          <div className="mt-8 flex flex-col-reverse md:flex-row items-start justify-between pr-5">
            <div className="flex-row flex items-start gap-x-10 mt-6 md:mt-0 flex-wrap gap-y-10">
              <div className="w-full sm:w-[326px] lg:w-[556px] flex items-center">
                <button className="rounded-l-[10px] bg-red_500 py-[14.5px] flex items-center justify-center w-[63px]">
                  <Image
                    src="/searchIcon.svg"
                    width={20}
                    height={20}
                    alt="search"
                  />
                </button>
                <input
                  type="text"
                  placeholder={`Search Live`}
                  className="font-normal text-[17px] py-3 pl-6 text-grey_700 flex-1 bg-black3 outline-none placeholder:text-grey_700"
                  value={searchParams}
                  onChange={(e) => handleSearchfilter(e.target.value)}
                />
              </div>

              <div
                className="admin-tablist"
                role="tablist"
                aria-label="Live content type"
              >
                {TABS.map((x, i) => {
                  const active = x.toLowerCase() === tab;
                  return (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={active}
                      key={i}
                      onClick={() => [setTab(x.toLowerCase()), setPg(1)]}
                      className={`${roboto_500.className} admin-tab ${active ? "admin-tab-active" : ""}`}
                    >
                      {x}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* add butn */}
            <div
              onClick={() => setStage("add")}
              className={`${roboto_500.className} ml-auto md:ml-0 mt-2 md:mt-0 font-medium text-lg text-white bg-red_500 rounded-r-[10px] py-[10px] text-center w-[145px] cursor-pointer`}
            >
              Add
            </div>
          </div>

          <div className="mt-8 w-full pr-5">
            <div className="w-full overflow-x-auto py-5 pb-6 pl-0 -ml-4 sm:ml-0 sm:pl-3 pr-10">
              <table
                className={`${roboto_400.className} w-[calc(100%-20px)] min-w-[810px] lg:ml-5`}
              >
                <thead className="mb-3">
                  <tr>
                    <th className="w-12">
                      <SelectAllCheckbox group={`live-${tab}`} />
                    </th>
                    {LIVE_TH.map((t, i) => {
                      return (
                        <th
                          key={i}
                          className={`${roboto_500.className} font-medium text-lg text-white uppercase`}
                        >
                          {t}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {liveTableFiltered.map((tx, indx) => {
                    return (
                      <tr
                        key={indx}
                        className={`${roboto_400.className} text-white h-[110px]`}
                      >
                        <td className="w-12">
                          <RowCheckbox
                            group={`live-${tab}`}
                            value={tx._id}
                            label={`Select ${tx.title}`}
                          />
                        </td>
                        <td className=" text-white py-2 w-[250px]" key={indx}>
                          <div className="flex items-center pl-2 py-1 pr-1 rounded w-fit ">
                            <SafeImage
                              src={tx.coverPhoto}
                              fallbackSrc="/coverphoto.png"
                              width={42}
                              height={42}
                              alt="profiles"
                              className="h-[42px] w-[42px] rounded-lg object-cover"
                            />
                            <div className="ml-2.5">
                              <p
                                className={`${roboto_500.className} capitalize font-medium text-[#fff] text-[15px]`}
                              >
                                {tx.title}
                              </p>
                              <div className="flex items-center -mt-[2px]">
                                <Image
                                  src="/views.svg"
                                  width={12.5}
                                  height={10}
                                  alt="views"
                                />
                                <p
                                  className={`${roboto_400.className} font-normal text-[13px] text-grey_800 ml-1.5 `}
                                >
                                  {formatAmount(tx.viewsCount.toString())}
                                </p>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="text-center font-normal text-xs capitalize">
                          {tx.pg}
                        </td>

                        <td className="text-center font-normal text-xs capitalize">
                          {tx.vidClass}
                        </td>

                        <td className="text-center font-normal text-xs uppercase">
                          {new Date(tx.expiry)
                            .toLocaleDateString()
                            .replaceAll("/", "-")}
                        </td>

                        <td className="text-center font-normal text-xs capitalize">
                          {tx.active ? "active" : "inactive"}
                        </td>

                        <td className="">
                          <div className="flex items-center justify-center gap-x-5">
                            <button>
                              <Image
                                src="/liveGreen.svg"
                                width={20}
                                height={20}
                                alt="live button"
                              />
                            </button>
                            <button
                              onClick={() => [
                                setEvent(tx),
                                setTab(tx.type + "s"),
                                setStage("add"),
                              ]}
                            >
                              <Image
                                src="/edit.svg"
                                width={14}
                                height={14}
                                alt="edit"
                              />
                            </button>
                            <button onClick={() => handleDelete(tx._id)}>
                              <Image
                                src="/delete.svg"
                                width={15}
                                height={18}
                                alt="delete"
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 px-4 pb-8">
            <ListPagination
              page={pg}
              itemCount={liveTable.length}
              onPageChange={setPg}
              isLoading={isLoading || loading}
            />
          </div>
        </div>
      );

    case "add":
      return (
        <div className="h-[calc(100%-58px)] flex flex-col min-h-fit relative">
          <div className="mt-8 flex flex-col md:flex-row items-start md:items-center justify-between pr-5">
            <div className="w-full sm:w-[326px] lg:w-[556px] flex items-center"></div>

            {/* add butn */}
            <div
              onClick={() => [
                setStage("main"),
                setEvent(null),
                setVideoTrailer(null),
                setCoverImage(null),
                setImage(null),
              ]}
              className={`${roboto_500.className} ml-auto md:ml-0 mt-2 md:mt-0 font-medium text-lg text-white bg-red_500 rounded-r-[10px] py-[10px] text-center w-[145px] cursor-pointer`}
            >
              Back
            </div>
          </div>

          <div
            className="admin-tablist mt-8"
            role="tablist"
            aria-label="Live content type"
          >
            {!selectedEvent &&
              TABS.map((x, i) => {
                const active = x.toLowerCase() === tab;
                return (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    key={i}
                    onClick={() => setTab(x.toLowerCase())}
                    className={`${roboto_500.className} admin-tab ${active ? "admin-tab-active" : ""}`}
                  >
                    {x}
                  </button>
                );
              })}
          </div>

          <div
            className={`flex-1 ${isEVENT || isPodcast || isTVSHOW ? "min-h-[1400px]" : "min-h-[850px]"} md:min-h-[500px] lg:min-h-fit min-w-fit w-full h-full bg-black3 -mt-1 p-5 lg:p-10 lg:pl-16 lg:pt-16`}
          >
            <div className="flex mt-10 sm:mt-0 md:flex-row items-start gap-x-16 lg:gap-x-16">
              {/* LEFT START */}
              <div className="flex-1 min-w-[300px] space-y-7">
                <div className="flex items-start flex-wrap gap-y-4">
                  <div className="space-y-7 flex-1">
                    {isChannel ? (
                      <>
                        <div className="w-[75%]">
                          <label
                            htmlFor="name"
                            className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                          >
                            CHANNEL NAME *
                          </label>
                          <CustomInput
                            required
                            type="text"
                            placeholder=""
                            id="name"
                            className="font-normal text-sm py-1 mt-2 border border-border_grey rounded-sm"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                          />
                        </div>
                        <div className="w-[75%]">
                          <label
                            htmlFor="channel-location"
                            className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                          >
                            LOCATION *
                          </label>
                          <CustomInput
                            required
                            type="text"
                            placeholder="e.g. Lagos, Nigeria"
                            id="channel-location"
                            className="font-normal text-sm py-1 mt-2 border border-border_grey rounded-sm"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-[75%]">
                          <label
                            htmlFor="name"
                            className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                          >
                            {isEVENT ? "EVENT" : isTVSHOW ? "SHOW" : ""} TITLE*
                          </label>
                          <CustomInput
                            required
                            type="text"
                            placeholder=""
                            id="name"
                            className="font-normal text-sm py-1 mt-2 border border-border_grey rounded-sm"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                          />
                        </div>

                        <div className="w-[75%]">
                          <label
                            htmlFor="subtitle"
                            className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                          >
                            LOCATION*
                          </label>
                          <CustomInput
                            required
                            type="text"
                            placeholder=""
                            id="name"
                            className="font-normal text-sm py-1 mt-2 border border-border_grey rounded-sm"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                          />
                        </div>
                      </>
                    )}

                    <div className="flex flex-row items-start w-[75%] gap-x-5 lg:gap-x-14">
                      <div className="flex-1">
                        <label
                          htmlFor="name"
                          className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                        >
                          CLASS*
                        </label>
                        <SelectInputForm
                          placeholder={_class}
                          setType={setClass}
                          selectData={["Free", "Premium"]}
                          className="font-normal h-[30px] mt-1 text-sm py-2 lg:pl-3 border border-border_grey rounded-sm"
                          textStyles="text-grey_500 text-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <label
                          className={`${roboto_500.className} font-medium text-white text-base ml-2.5`}
                        >
                          PG*
                        </label>
                        <SelectInputForm
                          placeholder={pg_M}
                          setType={setPG_}
                          selectData={["13+", "18+"]}
                          className="font-normal h-[30px] mt-1 text-sm py-2 lg:pl-3 border border-border_grey rounded-sm"
                          textStyles="text-grey_500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="mt-6 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 w-[75%]">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p
                            className={`${roboto_500.className} font-medium text-white text-base`}
                          >
                            LICENSOR SALES REPORT
                          </p>
                          <p className="mt-1 text-xs text-grey_600">
                            Private, view-only sales link.
                          </p>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-grey_500">
                          <input
                            type="checkbox"
                            checked={ownerReportEnabled}
                            onChange={(e) =>
                              setOwnerReportEnabled(e.target.checked)
                            }
                          />
                          Enable
                        </label>
                      </div>
                      <div className="mt-4 grid gap-4 md:grid-cols-3">
                        <div>
                          <label className="text-xs text-grey_500">
                            Licensor email
                          </label>
                          <CustomInput
                            type="email"
                            value={licensorEmail}
                            onChange={(e) => setLicensorEmail(e.target.value)}
                            placeholder="owner@example.com"
                            className="font-normal text-grey_500 text-sm py-2 mt-2 border border-border_grey rounded-sm"
                          />
                          <button
                            type="button"
                            disabled={sendingOwnerReport || !licensorEmail.trim()}
                            onClick={async () => {
                              if (!licensorEmail.trim()) return;
                              if (!selectedEvent?._id) {
                                setSendOwnerReportAfterSave(true);
                                setOwnerReportEnabled(true);
                                toast("Save the content to send the licensee link.", {
                                  type: "info",
                                });
                                return;
                              }
                              setSendingOwnerReport(true);
                              const settings = await updateOwnerReportSettings(
                                "live",
                                selectedEvent._id,
                                {
                                  licensorEmail: licensorEmail.trim(),
                                  ownerReportEnabled: true,
                                  ownerReportFrequency,
                                  ownerReportTimezone,
                                },
                              );
                              const report = settings.ok
                                ? await sendOwnerReport("live", selectedEvent._id)
                                : settings;
                              setSendingOwnerReport(false);
                              toast(
                                report.ok
                                  ? "Licensee report link sent"
                                  : report.data?.message ||
                                      "Licensee report link could not be sent.",
                                { type: report.ok ? "success" : "error" },
                              );
                            }}
                            className="mt-2 rounded-md border border-red-500/60 px-3 py-2 text-xs font-medium text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {sendingOwnerReport ? "Sending…" : "Send now"}
                          </button>
                        </div>
                        <div>
                          <label className="text-xs text-grey_500">
                            Frequency
                          </label>
                          <SelectInputForm
                            placeholder={ownerReportFrequency}
                            setType={(value) =>
                              setOwnerReportFrequency(
                                value as "daily" | "weekly" | "monthly",
                              )
                            }
                            selectData={["daily", "weekly", "monthly"]}
                            className="border-border_grey text-grey_500 rounded-sm mt-2"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-grey_500">
                            Timezone
                          </label>
                          <CustomInput
                            type="text"
                            value={ownerReportTimezone}
                            onChange={(e) =>
                              setOwnerReportTimezone(e.target.value)
                            }
                            className="font-normal text-grey_500 text-sm py-2 mt-2 border border-border_grey rounded-sm"
                          />
                        </div>
                      </div>
                    </div>

                    {false && (
                      <div className="flex w-[75%] gap-5 lg:gap-14">
                        <div className="flex-1">
                          <label
                            className={`${roboto_500.className} text-base text-white`}
                          >
                            CURRENCY *
                          </label>
                          <SelectInputForm
                            placeholder={currency}
                            setType={setCurrency}
                            selectData={["NGN", "USD", "GMD"]}
                            className="font-normal h-[30px] mt-1 text-sm py-2 lg:pl-3 border border-border_grey rounded-sm"
                            textStyles="text-grey_500 text-sm"
                          />
                        </div>
                        <div className="flex-1">
                          <label
                            htmlFor="live-amount"
                            className={`${roboto_500.className} text-base text-white`}
                          >
                            PRICE *
                          </label>
                          <CustomInput
                            required
                            type="number"
                            min="1"
                            placeholder="0"
                            id="live-amount"
                            value={amount}
                            onChange={(event) => setAmount(event.target.value)}
                            className="font-normal text-sm py-1 mt-2 border border-border_grey rounded-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {!isChannel && (
                    <div className="flex items-start gap-x-10 lg:gap-x-20">
                      <div className="w-full md:w-[350px] md:ml-auto mt-10">
                        <p
                          className={`${roboto_500.className} font-medium text-sm text-[#909090] mb-2`}
                        >
                          Upload Cover Image *
                        </p>
                        <PosterUploadGuide orientation="landscape" />
                        <div className="flex justify-between w-full border overflow-hidden border-[#D9D9D938] rounded-tr-[5px] rounded-br-[5px]">
                          <div className="flex items-center ml-5 py-2 relative">
                            <div
                              className={`${roboto_500.className} min-w-fit mr-3 bg-grey_500 rounded-[4px] border border-white py-[3px] px-2 text-xs text-black`}
                            >
                              Choose File
                            </div>
                            <span
                              className={`${roboto_400.className} flex-1 truncate text-xs text-grey_500`}
                            >
                              {coverImage
                                ? truncateText(20, coverImage.name)
                                : "No File selected"}
                            </span>
                            <input
                              type="file"
                              id="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) => handleInput(e, "cover")}
                              className="absolute z-20 opacity-0"
                            />
                          </div>
                          <div
                            className={`${roboto_500.className} cursor-pointer text-white text-[15px] bg-[#EE2726] h-[42px] px-4 flex items-center justify-center`}
                          >
                            UPLOAD
                          </div>
                        </div>

                        <div className="h-[150px] flex flex-row items-end mt-5 justify-center gap-x-3">
                          {coverImage && (
                            <>
                              <SafeImage
                                id="upload"
                                src={coverImage.url}
                                fallbackSrc="/coverphoto.png"
                                width={298}
                                height={159}
                                alt="uploaded"
                                className="rounded-[10px] w-[298px] h-[159px]"
                              />
                              <button
                                className="hover:scale-110 transition-all duration-200"
                                onClick={() => setCoverImage(null)}
                              >
                                <Image
                                  src="/delete.svg"
                                  width={16}
                                  height={16}
                                  alt="delete icon"
                                />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="w-full md:w-[350px] md:ml-auto mt-10">
                        <p
                          className={`${roboto_500.className} font-medium text-sm text-[#909090] mb-2`}
                        >
                          Upload Video Trailer *
                        </p>
                        <div className="flex justify-between w-full border overflow-hidden border-[#D9D9D938] rounded-tr-[5px] rounded-br-[5px]">
                          <div className="flex items-center ml-5 py-2 relative">
                            <div
                              className={`${roboto_500.className} mr-3 min-w-fit bg-grey_500 rounded-[4px] border border-white py-[3px] px-2 text-xs text-black`}
                            >
                              Choose File
                            </div>
                            <span
                              className={`${roboto_400.className} text-xs truncate text-grey_500`}
                            >
                              {videoTrailer
                                ? truncateText(20, videoTrailer.name)
                                : "No File selected"}
                            </span>
                            <input
                              type="file"
                              id="file"
                              accept="video/*"
                              onChange={(e) => handleInput(e, "video")}
                              className="absolute z-20 opacity-0"
                            />
                          </div>
                          <div
                            className={`${roboto_500.className} cursor-pointer text-white text-[15px] bg-[#EE2726] h-[42px] px-4 flex items-center justify-center`}
                          >
                            UPLOAD
                          </div>
                        </div>

                        <div className="h-[165px] flex flex-row items-end mt-5 justify-center gap-x-3">
                          {videoTrailer && (
                            <>
                              <div className="rounded-[10px] w-[292px] h-[159px] relative overflow-hidden">
                                <div
                                  style={{ zIndex: isPlaying ? 20 : 0 }}
                                  className="absolute w-full h-full"
                                >
                                  <ReactPlayer
                                    playing={isPlaying}
                                    muted={false}
                                    controls={isPlaying}
                                    url={videoTrailer.url}
                                    width="100%"
                                    height="100%"
                                    volume={1}
                                    onEnded={() => setIsPlaying(false)}
                                  />
                                </div>

                                <div className="flex items-center justify-center absolute w-full h-full bg-black/50 z-[9999px]">
                                  <button
                                    style={{
                                      display: isPlaying ? "none" : "inline",
                                    }}
                                    onClick={(e) => handleVideo(e)}
                                  >
                                    <Image
                                      src="/playBtn.svg"
                                      alt=""
                                      width={30}
                                      height={30}
                                      className=" object-contain"
                                    />
                                  </button>
                                </div>
                              </div>

                              <button
                                className="hover:scale-110 transition-all duration-200"
                                onClick={() => setVideoTrailer(null)}
                              >
                                <Image
                                  src="/delete.svg"
                                  width={16}
                                  height={16}
                                  alt="delete icon"
                                />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="">
                  <label
                    className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                  >
                    CATEGORY{" "}
                    <span
                      className={`${roboto_500.className} font-medium text-[15px] text-[#909090]`}
                    >
                      (separate with a comma)
                    </span>
                    *
                  </label>
                  <div className="h-[110px] mt-2">
                    <SelectInputForm
                      placeholder=""
                      categoryListing={
                        <div className="flex flex-1 flex-row flex-wrap gap-x-3 gap-y-1.5">
                          {selectedCategories.map((item, i) => {
                            return (
                              <div
                                key={i + item}
                                className="flex flex-row items-center gap-x-[2px]"
                              >
                                <span
                                  className={`${roboto_500.className} text-sm text-white`}
                                >
                                  {item}
                                </span>
                                <button
                                  onClick={() =>
                                    setSelectedCategories((prev) =>
                                      prev.filter((x) => x !== item),
                                    )
                                  }
                                >
                                  <Image
                                    src="/small_close_btn.svg"
                                    width={9}
                                    height={9}
                                    alt=""
                                  />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      }
                      setType={setCat_Placeholder}
                      selectData={cat_List.map((x) => x.name)}
                      className="border-[#D9D9D938] h-[110px] items-start text-white rounded-sm flex-1"
                    />
                  </div>
                  {cat_List.length === 0 && (
                    <p className="mt-2 text-sm text-amber-300">
                      No active categories exist for{" "}
                      {LIVE_CATEGORY_LOCATION_BY_TAB[tab]}.{" "}
                      <Link
                        href="/categories"
                        className="font-medium text-red-300 underline underline-offset-2"
                      >
                        Add a live category
                      </Link>
                    </p>
                  )}
                </div>

                <div className="">
                  <label
                    className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                  >
                    Details*
                  </label>
                  <div className="h-[90px] relative border border-[#D9D9D938] mt-2">
                    <textarea
                      name="details"
                      maxLength={maxLength}
                      onChange={handleTextChange}
                      className={`${roboto_400.className} textarea w-full h-[80px] p-1 pl-2 outline-none bg-transparent text-sm text-white`}
                      value={details}
                    />
                    <p
                      className={`${roboto_400.className} absolute bottom-0 right-1 text-sm text-[#C4C4C4]`}
                    >
                      {details.length}/{maxLength}
                    </p>
                  </div>
                </div>

                <div className="pt-8 flex sm:flex-row flex-col flex-wrap gap-y-5 sm:items-end sm:justify-between">
                  {/* //here */}
                  <div className="relative">
                    <div className="flex-row flex items-end gap-x-1">
                      <div className="min-w-fit w-[207]">
                        <label
                          htmlFor="client"
                          className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                        >
                          ASSIGN TO CLIENT *
                        </label>
                        <CustomInput
                          required
                          type="text"
                          placeholder={
                            selectedEvent
                              ? selectedEvent.clientDetails.fullName
                              : client
                                ? client.fullname
                                : "Search client here and select from dropdown"
                          }
                          id="client"
                          className="font-normal text-sm py-2 mt-2 border border-border_grey rounded-sm placeholder:text-[#C4C4C4]"
                          value={searchClientParams}
                          onChange={(e) => handleSearch(e.target.value)}
                        />
                      </div>

                      {loading_C && (
                        <Lottie
                          animationData={LoadingSpinner}
                          loop
                          style={{ width: 35, height: 35, marginLeft: 15 }}
                        />
                      )}
                    </div>

                    {clientList.length > 0 && (
                      <div className="absolute top-12 mt-2 w-full border border-grey_1 rounded">
                        {clientList.map((content, i) => {
                          return (
                            <div
                              onClick={() => [
                                setClient(content),
                                setSearchClient(""),
                                setClientList([]),
                              ]}
                              className="text-white cursor-pointer bg-black2 p-3 w-full"
                              key={i}
                            >
                              {content.fullname}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="mr-20 mt-2 flex min-w-[280px] flex-col gap-2">
                    <label
                      htmlFor="live-start"
                      className={`${roboto_500.className} text-base text-white`}
                    >
                      SCHEDULED START *
                    </label>
                    <input
                      id="live-start"
                      type="datetime-local"
                      value={startDate}
                      min={trimIsoToMinutes(new Date().toISOString())}
                      onChange={(event) => setStartDate(event.target.value)}
                      className="rounded-sm border border-border_grey bg-transparent px-3 py-2 text-sm text-white"
                    />
                    <span className="text-xs text-grey_700">
                      Time is entered in your local timezone and stored as UTC.
                    </span>
                  </div>

                  <div className="flex flex-row items-center gap-x-2 mr-20 mt-2">
                    <span
                      className={`${roboto_500.className} text-white ml-1 text-base`}
                    >
                      Activate manually
                    </span>
                    <div
                      className={`w-[45px] h-[18px] flex items-center rounded-[15px] ${
                        isActive ? "bg-[#00E3A373]" : "bg-[#BCBDBD73]"
                      }`}
                    >
                      <div
                        onClick={() => setActive(!isActive)}
                        className={`w-[26px] h-[26px] rounded-full transition-all ease-in-out duration-500 ${
                          isActive
                            ? "translate-x-5 bg-green_400"
                            : "-translate-x-0 bg-[#BCBDBD]"
                        } `}
                      />
                    </div>
                  </div>

                  {!isChannel && (
                    <div className="min-w-[350px] flex flex-col sm:items-center sm:ml-10 lg:ml-36">
                      <label
                        className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                      >
                        EXPIRES{" "}
                        <span
                          className={`${roboto_500.className} font-medium text-[15px] text-[#909090]`}
                        >
                          (in Hours)
                        </span>
                        *
                      </label>
                      <div className="flex flex-row gap-x-2 items-center mt-2.5">
                        <CustomInput
                          required
                          type="text"
                          placeholder="0"
                          id="name"
                          className="w-[83px] font-normal text-sm text-center py-1 border border-border_grey rounded-sm"
                          onChange={(e) => handleGetEstimatedPrice(e)}
                        />

                        <button
                          className={`${roboto_400.className} min-w-fit py-1 px-2 text-[#747474] text-sm bg-[#333333]`}
                        >
                          Extend Hours
                        </button>
                      </div>
                      <div
                        className={`${roboto_500.className} flex flex-row items-center gap-x-2 text-[#909090] text-[32px] mt-2.5`}
                      >
                        ₦{formatAmount(eventEstimatedPrice.toString())}.00
                        {isEstimatedLoading && (
                          <Lottie
                            animationData={LoadingSpinner}
                            loop
                            style={{ width: 35, height: 35, marginRight: 5 }}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {/* LEFT END */}

              {/* RIGHT START */}
              {isChannel && (
                <div className="flex-1 min-w-[350px] lg:mr-2">
                  <div className="w-full md:w-[350px] md:ml-auto mt-10">
                    <p
                      className={`${roboto_500.className} font-medium text-sm text-[#909090] mb-2`}
                    >
                      Upload Cover Image *
                    </p>
                    <PosterUploadGuide orientation="landscape" />
                    <div className="flex justify-between w-full border overflow-hidden border-[#D9D9D938] rounded-tr-[5px] rounded-br-[5px]">
                      <div className="flex items-center ml-5 py-2 relative">
                        <div
                          className={`${roboto_500.className} min-w-fit mr-3 bg-grey_500 rounded-[4px] border border-white py-[3px] px-2 text-xs text-black`}
                        >
                          Choose File
                        </div>
                        <span
                          className={`${roboto_400.className} truncate text-xs text-grey_500`}
                        >
                          {coverImage
                            ? truncateText(20, coverImage.name)
                            : "No File selected"}
                        </span>
                        <input
                          type="file"
                          id="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleInput(e, "cover")}
                          className="absolute z-20 opacity-0"
                        />
                      </div>
                      <div
                        className={`${roboto_500.className} text-white text-[15px] bg-[#EE2726] h-[42px] px-4 flex items-center justify-center`}
                      >
                        UPLOAD
                      </div>
                    </div>

                    <div className="h-[150px] flex flex-row items-end mt-5 justify-center gap-x-3">
                      {coverImage && (
                        <>
                          <SafeImage
                            id="upload"
                            src={coverImage.url}
                            fallbackSrc="/coverphoto.png"
                            width={298}
                            height={159}
                            alt="uploaded"
                            className="rounded-[10px] w-[298px] h-[159px]"
                          />
                          <button
                            className="hover:scale-110 transition-all duration-200"
                            onClick={() => setCoverImage(null)}
                          >
                            <Image
                              src="/delete.svg"
                              width={16}
                              height={16}
                              alt="delete icon"
                            />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* {isChannel ? ( */}
                  <div className="w-full md:w-[350px] md:ml-auto mt-16">
                    <p
                      className={`${roboto_500.className} font-medium text-sm text-[#909090] mb-2`}
                    >
                      Upload Channel logo *
                    </p>
                    <div className="flex justify-between w-full border overflow-hidden border-[#D9D9D938] rounded-tr-[5px] rounded-br-[5px]">
                      <div className="flex items-center ml-5 py-2 relative">
                        <div
                          className={`${roboto_500.className} min-w-fit mr-3 bg-grey_500 rounded-[4px] border border-white py-[3px] px-2 text-xs text-black`}
                        >
                          Choose File
                        </div>
                        <span
                          className={`${roboto_400.className} truncate text-xs text-grey_500`}
                        >
                          {image
                            ? truncateText(20, image.name)
                            : "No File selected"}
                        </span>
                        <input
                          type="file"
                          id="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleInput}
                          className="absolute z-20 opacity-0"
                        />
                      </div>
                      <div
                        className={`${roboto_500.className} text-white text-[15px] bg-[#EE2726] h-[42px] px-4 flex items-center justify-center`}
                      >
                        UPLOAD
                      </div>
                    </div>

                    <div className="h-[133px] flex flex-row items-end mt-5 justify-center gap-x-3">
                      {image && (
                        <>
                          <SafeImage
                            // id="upload"
                            src={image.url}
                            fallbackSrc="/coverphoto.png"
                            width={110}
                            height={153}
                            alt="uploaded"
                            className="h-[153px] w-[110px] rounded-[10px]"
                          />
                          <button
                            className="hover:scale-110 transition-all duration-200"
                            onClick={() => setImage(null)}
                          >
                            <Image
                              src="/delete.svg"
                              width={16}
                              height={16}
                              alt="delete icon"
                            />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="min-w-fit flex flex-col items-center sm:ml-10 lg:ml-36">
                    <label
                      className={`${roboto_500.className} font-medium text-white text-base ml-2.5 mb-1`}
                    >
                      EXPIRES{" "}
                      <span
                        className={`${roboto_500.className} font-medium text-[15px] text-[#909090]`}
                      >
                        (in Hours)
                      </span>
                      *
                    </label>
                    <div className="flex flex-row gap-x-2 items-center mt-2.5">
                      <CustomInput
                        required
                        type="text"
                        placeholder="0"
                        id="name"
                        className="w-[83px] font-normal text-sm text-center py-1 border border-border_grey rounded-sm"
                        value={eventHours}
                        onChange={(e) => handleGetEstimatedPrice(e)}
                      />

                      <button
                        className={`${roboto_400.className} min-w-fit py-1 px-2 text-[#747474] text-sm bg-[#333333]`}
                      >
                        Extend Hours
                      </button>
                    </div>
                    <div
                      className={`${roboto_500.className} flex flex-row items-center gap-x-2 text-[#909090] text-[32px] mt-2.5`}
                    >
                      ₦{formatAmount(eventEstimatedPrice.toString())}.00
                      {isEstimatedLoading && (
                        <Lottie
                          animationData={LoadingSpinner}
                          loop
                          style={{ width: 35, height: 35, marginRight: 5 }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
              {/* RIGHT END */}
            </div>

            <label className="mt-10 flex w-fit cursor-pointer items-center gap-3 text-sm text-white">
              <input
                type="checkbox"
                checked={addToUpcoming}
                onChange={(event) => setAddToUpcoming(event.target.checked)}
                className="h-4 w-4 accent-red_500"
              />
              <span>
                Show on Upcoming
                <span className="mt-0.5 block text-xs text-grey_700">
                  Makes this live item visible in the mobile app before it
                  starts.
                </span>
              </span>
            </label>

            <div className="w-[170px] mt-6">
              <AppButton
                onClick={handleCreateLive}
                title="SAVE"
                className="w-full"
                isLoading={loading_B}
                disabled={
                  location.trim() === "" ||
                  title.trim() === "" ||
                  details.trim() === "" ||
                  pg_M === "Select" ||
                  _class === "Select" ||
                  !startDate ||
                  Number(eventHours) <= 0 ||
                  !client ||
                  selectedCategories.length === 0 ||
                  loading_B ||
                  !coverImage?.file ||
                  (isChannel ? !image?.file : !videoTrailer?.file) ||
                  false
                }
              />
              {formError && (
                <p
                  role="alert"
                  className="mt-2 min-w-[320px] text-sm text-red_500"
                >
                  {formError}
                </p>
              )}
            </div>
          </div>
        </div>
      );
  }
}

export default SuperAdminComp;
