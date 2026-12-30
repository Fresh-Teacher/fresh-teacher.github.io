import { EqualizerBars } from './EqualizerBars';
import { useState, type ReactNode } from 'react';
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { Music2, Play, Pause, Search, ArrowRight, Headphones, Disc3, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMusicPlayer } from './MusicPlayerProvider';
import { DownloadButton } from './DownloadButton';
import type { ArtistSummary, MusicTrack } from '@/lib/music/types';
import { artworkFallback, resolveArtwork } from '@/lib/music/artwork';
export function Artwork({src,name,artist=false,className=''}:{src:string;name:string;artist?:boolean;className?:string}) {
 const [failure,setFailure]=useState<{source:string;original:boolean;failed:boolean}>();
 const currentFailure=failure?.source===src?failure:undefined;
 const current=currentFailure?.original?src:resolveArtwork(src);
 const handleFailure=()=>setFailure({source:src,original:true,failed:!artworkFallback(src,current)});
 return currentFailure?.failed || !src || src.includes('no_cover') ? <div className={`artwork flex items-center justify-center ${artist?'artist-artwork':''} ${className}`} role="img" aria-label={name}><Music2 className="size-12 text-muted-foreground"/></div> : <img className={`artwork ${artist?'artist-artwork':''} ${className}`} src={current} alt={name} loading="lazy" decoding="async" ref={image=>{if(image?.complete && image.currentSrc && image.naturalWidth===0) handleFailure();}} onError={handleFailure}/>;
}
/** Artwork navigates; the adjacent playback control owns listening. */
export function SongArtwork({track,className='',name}:{track:MusicTrack;className?:string;name?:string}) {
 return <Link {...(track.kind === "radio" ? { to: "/radio/station/$stationId" as const, params: { stationId: track.id } } : { to: "/music/song/$artistId/$songId" as const, params: { artistId: track.artistId, songId: track.id } })} preload={false} className={`song-artwork-link ${className}`} aria-label={`Open ${track.title} ${track.kind === "radio" ? "radio" : "song"} page`}><Artwork src={track.cover} name={name??track.title}/></Link>;
}
export function ArtistCard({artist}:{artist:ArtistSummary}) {
 return <Link to="/music/artist/$artistId" params={{artistId:artist.id}} preload={false} className="artist-card group min-w-0"><Artwork src={artist.imageUrl} name={artist.name} artist/><p className="mt-3 truncate text-sm font-semibold group-hover:text-primary">{artist.name}</p><p className="mt-1 text-xs text-muted-foreground">{artist.trackCount.toLocaleString()} songs</p></Link>;
}
export function Section({title,children,more=false}:{title:string;children:ReactNode;more?:boolean}) {
 return <section className="mt-9"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{title}</h2>{more && <Link to="/music/artists" search={{letter:'All',page:1,q:''}} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">View all <ArrowRight className="size-3"/></Link>}</div>{children}</section>;
}
export function TrackRow({track,index,queue}:{track:MusicTrack;index:number;queue:MusicTrack[]}) {
 const p=useMusicPlayer();const active=p.currentTrack?.id===track.id && p.currentTrack.artistId===track.artistId;
 const label=`${active&&(p.isPlaying||p.isLoading)?'Pause':'Play'} ${track.title}`;
 return <div className="track-row"><SongArtwork track={track} name={`${track.title} artwork`}/><div className="min-w-0"><Link to="/music/song/$artistId/$songId" params={{artistId:track.artistId,songId:track.id}} preload={false} className={`block truncate py-0.5 text-[15px] font-semibold hover:underline ${active?'text-primary':''}`}>{track.title}</Link><Link to="/music/artist/$artistId" params={{artistId:track.artistId}} preload={false} className="block w-fit max-w-full truncate py-1 text-sm text-muted-foreground hover:underline">{track.artist}</Link></div><Button size="icon" variant="ghost" className={`song-icon-control ${active?'text-primary':''}`} aria-label={label} title={label} disabled={!track.audioUrl} onClick={()=>active?p.toggle():p.playTrack(track,queue)}>{active&&p.isLoading?<EqualizerBars />:active&&p.isPlaying?<Pause/>:<Play/>}</Button><DownloadButton track={track} iconOnly/><span className="sr-only">Song {index+1}</span></div>;
}
export function SongCard({track,queue}:{track:MusicTrack;queue:MusicTrack[]}) { const p=useMusicPlayer();const active=p.currentTrack?.id===track.id&&p.currentTrack.artistId===track.artistId;return <div className="min-w-0"><div className="group relative"><SongArtwork track={track} className="w-full"/><Button size="icon" aria-label={`${active&&(p.isPlaying||p.isLoading)?'Pause':'Play'} ${track.title}`} className="absolute bottom-2 right-2 rounded-full" onClick={()=>active?p.toggle():p.playTrack(track,queue)}>{active&&p.isLoading?<EqualizerBars />:active&&p.isPlaying?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</Button></div><Link to="/music/song/$artistId/$songId" params={{artistId:track.artistId,songId:track.id}} preload={false} className="mt-3 block truncate py-0.5 text-[15px] font-bold hover:text-primary">{track.title}</Link><Link to="/music/artist/$artistId" params={{artistId:track.artistId}} preload={false} className="mt-1 block w-fit max-w-full truncate py-1 text-sm text-muted-foreground hover:text-primary hover:underline">{track.artist}</Link></div>;}
export function CatalogError({reset}:ErrorComponentProps) { const router=useRouter();return <div className="py-20 text-center"><Headphones className="mx-auto mb-5 size-10 text-primary"/><h1 className="text-xl font-bold">Music couldn’t be loaded</h1><p className="my-4 text-muted-foreground">Check your connection and try again.</p><Button onClick={()=>{void router.invalidate();reset();}}>Try again</Button></div>; }
export function MissingMusic(){return <div className="py-20 text-center"><Disc3 className="mx-auto mb-5 size-10 text-muted-foreground"/><h1 className="text-xl font-bold">Not in the collection</h1><Button asChild className="mt-5"><Link to="/music/artists" search={{letter:'All',q:'',page:1}}>Browse artists</Link></Button></div>;}
export function SearchForm({value,onSearch}:{value:string;onSearch:(q:string)=>void}) {const [text,setText]=useState(value);return <form className="search-form flex w-full items-center gap-3 rounded-md border border-border bg-card px-3" onSubmit={e=>{e.preventDefault();onSearch(text.trim());}}><Search className="size-4 shrink-0 text-muted-foreground"/><input aria-label="Search artists or songs" placeholder="Search artists or songs" value={text} onChange={e=>setText(e.target.value)} className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"/><Button variant="ghost" size="icon" type="submit" aria-label="Search"><ArrowRight/></Button></form>;}
export { PAGE_SIZE } from '@/lib/music/types';
export function Pager({page,pages,label,onPage}:{page:number;pages:number;label:string;onPage:(page:number)=>void}) {
 if(pages<=1) return null;
 return <nav aria-label={label} className="pager"><Button variant="outline" disabled={page<=1} onClick={()=>onPage(page-1)}><ChevronLeft/>Previous</Button><span className="text-sm text-muted-foreground">Page {page} of {pages}</span><Button variant="outline" disabled={page>=pages} onClick={()=>onPage(page+1)}>Next<ChevronRight/></Button></nav>;
}
