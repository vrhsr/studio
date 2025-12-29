'use client';

import React, { useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Lock } from 'lucide-react';

type Slide = {
  id: string;
  number: number;
  url: string;
  medicineName: string;
};

// A more specific, fixed list of 36 standard slides with medicine names
const allSlides: Slide[] = [
  { id: 'slide-1', number: 1, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006372/01_SPICA-SG_sgbh8x.jpg', medicineName: 'SPICA-SG' },
  { id: 'slide-2', number: 2, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006372/02_ACEDORA_olo5se.jpg', medicineName: 'ACEDORA' },
  { id: 'slide-3', number: 3, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006372/03_AMIGLAND-10_tlvmgp.jpg', medicineName: 'AMIGLAND-10' },
  { id: 'slide-4', number: 4, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006372/04_AMIGLAND-C_n5fl8m.jpg', medicineName: 'AMIGLAND-C' },
  { id: 'slide-5', number: 5, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006373/05_AURIUM-AP_xkafpq.jpg', medicineName: 'AURIUM-AP' },
  { id: 'slide-6', number: 6, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006373/06_BROSILENTUS_jkpc5v.jpg', medicineName: 'BROSILENTUS' },
  { id: 'slide-7', number: 7, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006373/07_BROLINCTUS-LS_gbqpwl.jpg', medicineName: 'BROLINCTUS-LS' },
  { id: 'slide-8', number: 8, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006373/08_CALCISURE-TAB-SYP_abh094.jpg', medicineName: 'CALCISURE-TAB-SYP' },
  { id: 'slide-9', number: 9, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006373/09_DERIVIT-200ML_crgfyp.jpg', medicineName: 'DERIVIT-200ML' },
  { id: 'slide-10', number: 10, url: `https://picsum.photos/seed/110/1920/1080`, medicineName: 'Iron-Up' },
  { id: 'slide-11', number: 11, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006374/11_DERIVIT-DHA_zyib0i.jpg', medicineName: 'DERIVIT-DHA' },
  { id: 'slide-12', number: 12, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/12_DERIVIT_yak3im.jpg', medicineName: 'DERIVIT' },
  { id: 'slide-13', number: 13, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006372/13_DORA_qgcu5z.jpg', medicineName: 'DORA' },
  { id: 'slide-14', number: 14, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006372/14_DORA-650_ankzh6.jpg', medicineName: 'DORA-650' },
  { id: 'slide-15', number: 15, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006373/15_DORACOLD_mcrp7m.jpg', medicineName: 'DORACOLD' },
  { id: 'slide-16', number: 16, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006374/16_FEROGLAD_z4ze8y.jpg', medicineName: 'FEROGLAD' },
  { id: 'slide-17', number: 17, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006374/17-FERIGLAD_bukfxv.jpg', medicineName: 'FERIGLAD' },
  { id: 'slide-18', number: 18, url: `https://picsum.photos/seed/118/1920/1080`, medicineName: 'Ortho-Flex' },
  { id: 'slide-19', number: 19, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006374/19_GABAGLAND_zrtadk.jpg', medicineName: 'GABAGLAND' },
  { id: 'slide-20', number: 20, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/20_LAXSIV_y2k60x.jpg', medicineName: 'LAXSIV' },
  { id: 'slide-21', number: 21, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/21_MEFEKA-P-200MG_ncprdw.jpg', medicineName: 'MEFEKA-P-200MG' },
  { id: 'slide-22', number: 22, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/22_MEFEKA-P_zserib.jpg', medicineName: 'MEFEKA-P' },
  { id: 'slide-23', number: 23, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/23_MEVITOL-B_cqf7cg.jpg', medicineName: 'MEVITOL-B' },
  { id: 'slide-24', number: 24, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/24_OFGLAND-OZ_gkoadn.jpg', medicineName: 'OFGLAND-OZ' },
  { id: 'slide-25', number: 25, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006375/25_PANTAGLAND-DSR_g7lp4n.jpg', medicineName: 'PANTAGLAND-DSR' },
  { id: 'slide-26', number: 26, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006376/26_PERISG_gk8vui.jpg', medicineName: 'PERISG' },
  { id: 'slide-27', number: 27, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006401/27_RABIGLAND-DSR_dew6nc.jpg', medicineName: 'RABIGLAND-DSR' },
  { id: 'slide-28', number: 28, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006401/28_SILENTUS-DX_ndv2bn.jpg', medicineName: 'SILENTUS-DX' },
  { id: 'slide-29', number: 29, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006400/29_SILENTUS-P_luhkmv.jpg', medicineName: 'SILENTUS-P' },
  { id: 'slide-30', number: 30, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006400/30_SPIKAZYME_tyan4l.jpg', medicineName: 'SPIKAZYME' },
  { id: 'slide-31', number: 31, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006400/31_SUCRAFT_civqrb.jpg', medicineName: 'SUCRAFT' },
  { id: 'slide-32', number: 32, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006400/32_SUCRAFT-O_ynl51i.jpg', medicineName: 'SUCRAFT-O' },
  { id: 'slide-33', number: 33, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006401/33_ULCIGLAD_v6ncoq.jpg', medicineName: 'ULCIGLAD' },
  { id: 'slide-34', number: 34, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006401/34_UTRONIM_jogybh.jpg', medicineName: 'UTRONIM' },
  { id: 'slide-35', number: 35, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006401/35_VITAGLAD_eyeixy.jpg', medicineName: 'VITAGLAD' },
  { id: 'slide-36', number: 36, url: 'https://res.cloudinary.com/daxtfjb3u/image/upload/v1767006401/36_THANKYOU_l2yyqj.jpg', medicineName: 'Thank You' },
];


export default function SlidesPage() {
  const sortedSlides = useMemo(() => {
    // Sort all slides by their number
    return allSlides.sort((a, b) => a.number - b.number);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Slides Library
        </h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Master Slide Templates</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {sortedSlides.map((slide) => (
              <div
                key={slide.id}
                className="group relative aspect-[16/9] w-full overflow-hidden rounded-lg border bg-card text-center transition-all"
              >
                <img
                  src={slide.url}
                  alt={`Slide ${slide.number}`}
                  className="h-full w-full object-cover"
                  data-ai-hint="presentation slide"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                <div className="absolute bottom-2 left-2 text-left text-white">
                  <p className="text-sm font-bold">{slide.medicineName}</p>
                </div>

                <div className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background/70 text-xs font-bold text-foreground">
                  {slide.number}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
