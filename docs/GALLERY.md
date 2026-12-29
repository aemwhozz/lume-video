[← Lume Video](../README.md) &nbsp; / &nbsp; [Português](../README.pt-PT.md) &nbsp; / &nbsp; [Offline cinema · ZIP](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume-films.zip)

# Six short films

The GIFs are silent excerpts exported by Lume. Click a preview to get the full MP4. The first film includes sound. The other five are visual studies. [Download the offline player](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume-films.zip), extract it and open **index.html** to play them all without a connection.

<a name="model-01"></a>

## 01　Model 01

**9:16**　·　10 s　·　[Full MP4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/model-01.mp4)　·　[GIF](films/model-01.gif)　·　[Build the 3D study](../lume-video/references/creative.md)

A moving light picks out the grooves in a volume dial. The meter follows 47 frequency bands in the score. A fictional device rendered with WebGL, with original music and foley made for this film using Sound.

<p align="center"><a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/model-01.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="films/model-01.jpg"><img src="films/model-01.gif" width="252" alt="Close-up of a brushed metal audio player as the dial turns and the sound meter responds."></picture></a></p>

<a name="vira"></a>

## 02　Vira

**1:1**　·　4.8 s　·　[Full MP4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/vira.mp4)　·　[GIF](films/vira.gif)　·　[Render the poster](../examples/titles.mjs)

A square poster for a fictional Lisbon studio. Four beats change the type, rotation and colour. The word stays readable as the composition changes.

<p align="center"><a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/vira.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="films/vira.jpg"><img src="films/vira.gif" width="360" alt="Four letters change scale, split into lines and turn into a rotating record sleeve."></picture></a></p>

<a name="orbita"></a>

## 03　Órbita

**16:9**　·　12 s　·　[Full MP4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/orbita.mp4)　·　[GIF](films/orbita.gif)　·　[Study the motion](../lume-video/references/movement.md)

A fine line coils into a ribbon, passes through the title and opens out into a lunar surface. The same circular movement connects the cuts.

<p align="center"><a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/orbita.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="films/orbita.jpg"><img src="films/orbita.gif" width="640" alt="A copper ribbon folds around two points of light against a dark sky."></picture></a></p>

<a name="demo"></a>

## 04　Cut by word

**16:9**　·　25.5 s　·　[Full MP4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/demo.mp4)　·　[GIF](films/demo.gif)　·　[Plan a walkthrough](../lume-video/references/showcase.md)

A stylised walkthrough of a Portuguese editing session. Follow the search, the word removal and the comparison between Reels and Stories. Captured interface details are part of a composed film.

<p align="center"><a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/demo.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="films/demo.jpg"><img src="films/demo.gif" width="640" alt="Search the transcript for light and watch a selected word leave the edit."></picture></a></p>

<a name="atelier"></a>

## 05　Atelier

**9:16**　·　47 s　·　[Full MP4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/atelier.mp4)　·　[GIF](films/atelier.gif)　·　[Try the editorial profiles](../lume-video/references/audiences.md)

Eight illustrated openings for different audiences. A record sleeve, a bakery poster and a ceramic pattern call for different lettering and timing.

<p align="center"><a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/atelier.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="films/atelier.jpg"><img src="films/atelier.gif" width="270" alt="A vinyl record turns beneath the title Ficou na fita in a portrait design."></picture></a></p>

<a name="lume"></a>

## 06　Lume

**1800 × 610**　·　4 s　·　[Full MP4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume.mp4)　·　[GIF](films/lume.gif)　·　[Render the masthead](../examples/titles.mjs)

An animated masthead for this repository. Curves pass through each other at different speeds while the small playhead marks one lap.

<p align="center"><a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="films/lume.jpg"><img src="films/lume.gif" width="850" alt="Fine copper lines drift behind a cream Lume wordmark."></picture></a></p>

## Try a different cut

Use the original MP4 you just downloaded. For instance, take the moment before the title appears in Órbita.

```sh
lume clip orbita.mp4 --start 0.45 --end 3.18 --silent --output ribbon.mp4
lume gif ribbon.mp4 --width 640 --fps 20 --output ribbon.gif
```

To submit a short study, read the [contribution guide](../CONTRIBUTING.md). The most useful examples explain a single creative decision that another editor can reproduce.
