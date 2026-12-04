<?php

namespace App\Support;

/**
 * Şemaların başlangıç içeriği (DiagramSeeder kullanır).
 */
final class DiagramDefaults
{
    /**
     * @return array<string, array{slug: string, title: string, orientation: string, root: array}>
     */
    public static function all(): array
    {
        return [
            'faaliyet' => [
                'slug' => 'faaliyet',
                'title' => 'Kurumsal Faaliyet Şeması',
                'orientation' => 'horizontal',
                'root' => self::activity(),
            ],
            'organizasyon' => [
                'slug' => 'organizasyon',
                'title' => 'Organizasyon Şeması',
                'orientation' => 'vertical',
                'root' => self::organization(),
            ],
        ];
    }

    private static function n(string $id, string $label, string $color, array $children = [], ?string $dashed = null): array
    {
        return ['id' => $id, 'label' => $label, 'color' => $color, 'dashedLinkTo' => $dashed, 'children' => $children];
    }

    /** @param list<string> $labels */
    private static function leaves(string $prefix, string $color, array $labels): array
    {
        $out = [];
        foreach ($labels as $i => $label) {
            $out[] = self::n($prefix.'_'.($i + 1), $label, $color);
        }

        return $out;
    }

    private static function activity(): array
    {
        return self::n('f_root', "DİYALİZ MERKEZİ\nSKS SETİ", 'black', [
            self::n('f_kurumsal', "KURUMSAL\nHİZMETLER", 'navy', [
                self::n('f_kurumsal_yapi', 'KURUMSAL YAPI', 'blue-light', self::leaves('f_kurumsal_yapi', 'blue-light', [
                    'ORGANİZASYON YAPISI', 'MİSYON, VİZYON VE DEĞERLER',
                ])),
                self::n('f_kalite', 'KALİTE YÖNETİMİ', 'blue', self::leaves('f_kalite', 'blue', [
                    'KALİTE YÖNETİM BİRİMİ', 'ÖZ DEĞERLENDİRME', 'HASTA GÜVENLİĞİ KOMİTESİ',
                    'ÇALIŞAN GÜVENLİĞİ KOMİTESİ', 'EĞİTİM KOMİTESİ', 'TESİS GÜVENLİĞİ KOMİTESİ',
                ])),
                self::n('f_dokuman', 'DOKÜMAN YÖNETİMİ', 'blue-light', self::leaves('f_dokuman', 'blue-light', [
                    'DIŞ KAYNAKLI DOKÜMAN', 'PANOLARA ASILACAK DOKÜMAN',
                ])),
                self::n('f_risk', 'RİSK YÖNETİMİ', 'blue'),
                self::n('f_olay', 'İSTENMEYEN OLAY BİLDİRİM SİSTEMİ', 'blue-light'),
                self::n('f_acil', 'ACİL DURUM VE AFET YÖNETİMİ', 'blue', self::leaves('f_acil', 'blue', [
                    'ACİL DURUM VE AFET YÖNETİM EKİBİ', 'ACİL DURUM VE AFET YÖNETİMİNE YÖNELİK EĞİTİM', 'KIRMIZI KOD',
                ])),
                self::n('f_egitim', 'EĞİTİM YÖNETİMİ', 'blue-light', self::leaves('f_egitim', 'blue-light', [
                    'UYUM EĞİTİMLERİ', 'HİZMET İÇİ EĞİTİMLER', 'HASTA YAKINI EĞİTİMLERİ',
                ])),
                self::n('f_sosyal', 'SOSYAL SORUMLULUK', 'blue'),
            ]),
            self::n('f_hasta_calisan', "HASTA VE ÇALIŞAN ODAKLI HİZMETLER", 'brown', [
                self::n('f_deneyim', 'HASTA DENEYİMİ', 'orange-light', self::leaves('f_deneyim', 'orange-light', [
                    'HASTA HAKLARI', 'HASTA GÖRÜŞ ÖNERİ VE ŞİKÂYETLERİ', 'HASTA MEMNUNİYET ANKETLERİ',
                    'HASTA RIZASI', 'HASTA MAHREMİYETİ',
                ])),
                self::n('f_saglikli', 'SAĞLIKLI ÇALIŞMA YAŞAMI', 'orange', self::leaves('f_saglikli', 'orange', [
                    'İNSAN KAYNAKLARI', 'YILLIK HEDEFLER', 'SAĞLIK TARAMALARI', 'ÇALIŞMA GÜVENLİĞİ',
                    'ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKÂYET', 'ÇALIŞAN MEMNUNİYET ANKETLERİ',
                ])),
            ]),
            self::n('f_saglik', "SAĞLIK\nHİZMETLERİ", 'green', [
                self::n('f_bakim', 'HASTA BAKIMI', 'green-light'),
                self::n('f_ilac', 'İLAÇ YÖNETİMİ', 'green', self::leaves('f_ilac', 'green', [
                    'İLAÇ İSTEM KURALLARI', 'ADVERS ETKİ',
                ])),
                self::n('f_enfeksiyon', 'ENFEKSİYONLARIN ÖNLENMESİ', 'green-light', self::leaves('f_enfeksiyon', 'green-light', [
                    'ENFEKSİYON KONTROL KOMİTESİ', 'EL HİJYENİ',
                ])),
                self::n('f_lab', 'LABORATUVAR HİZMETLERİ', 'green'),
            ]),
            self::n('f_destek', "DESTEK\nHİZMETLERİ", 'maroon', [
                self::n('f_tesis', 'TESİS YÖNETİMİ', 'maroon-light', self::leaves('f_tesis', 'maroon-light', [
                    'BİNA TURLARI', 'TESİS KAYNAKLI DÜŞMELER', 'ÇEVRE DÜZENLENMESİ', 'TEKNİK EKİPMANLARIN GÜVENLİ KULLANIMI',
                ])),
                self::n('f_atik', 'ATIK YÖNETİMİ', 'maroon'),
                self::n('f_dis_kaynak', 'DIŞ KAYNAKLI KULLANIM', 'maroon-light'),
                self::n('f_kayit', 'TIBBİ KAYIT VE ARŞİV HİZMETLERİ', 'maroon', self::leaves('f_kayit', 'maroon', [
                    'BİLGİ MAHREMİYETİ',
                ])),
                self::n('f_otelcilik', 'OTELCİLİK HİZMETLERİ', 'maroon-light', self::leaves('f_otelcilik', 'maroon-light', [
                    'TEMİZLİK HİZMETLERİ', 'MUTFAK HİZMETLERİ',
                ])),
            ]),
            self::n('f_gosterge', "GÖSTERGE\nYÖNETİMİ", 'purple', [
                self::n('f_izleme', 'GÖSTERGELERİN İZLENMESİ', 'purple-light'),
                self::n('f_kalite_gosterge', 'KALİTE GÖSTERGELERİ', 'purple', self::leaves('f_kalite_gosterge', 'purple', [
                    'HİZMET KALİTE GÖSTERGELERİ', 'KLİNİK KALİTE GÖSTERGELERİ',
                ])),
            ]),
        ]);
    }

    private static function organization(): array
    {
        return self::n('o_root', 'ŞİRKET MDR.', 'navy', [
            self::n('o_muhasebe', 'MUHASEBE', 'navy'),
            self::n('o_isyeri_hekimi', "İŞ YERİ\nHEKİMİ", 'navy'),
            self::n('o_is_guvenligi', "İŞ GVN.\nUZM.", 'navy'),
            self::n('o_mesul_mudur', "MESUL\nMÜDÜR", 'navy', [
                self::n('o_kalite', "KALİTE\nYÖNETİMİ", 'navy'),
                self::n('o_ik', "İNSAN\nKAYNAKLARI", 'navy'),
                self::n('o_sorumlu_uzm', "SORUMLU\nUZM. HEKİM", 'navy', [
                    self::n('o_diyetisyen', 'DİYETİSYEN', 'navy'),
                    self::n('o_enfeksiyon', "ENFEKSİYON\nBİRİMİ", 'navy', [], 'o_sorumlu_hekim'),
                    self::n('o_sorumlu_hekim', "SORUMLU\nHEKİM", 'navy', [
                        self::n('o_sorumlu_hemsire', "SORUMLU\nHEMŞİRE", 'navy', [
                            self::n('o_teknikeri', "DİYALİZ\nTEKNİKERİ", 'navy'),
                            self::n('o_hemsire', "DİYALİZ\nHEMŞİRESİ", 'navy'),
                            self::n('o_teknisyen', "DİYALİZ\nTEKNİSYENİ", 'navy'),
                            self::n('o_dis_hizmetler', "DIŞ\nHİZMETLER", 'navy', [
                                self::n('o_lab', 'LABORATUVAR', 'navy'),
                                self::n('o_su', "SU SİSTEMİ\nTEK. SERVİS", 'navy'),
                                self::n('o_hmd', "HMD CİHAZI\nTEKNİK SERVİS", 'navy'),
                                self::n('o_atik', "TIBBİ\nATIK", 'navy'),
                                self::n('o_goruntuleme', 'GÖRÜNTÜLEME', 'navy'),
                            ]),
                            self::n('o_yardimci', "YARDIMCI\nPERSONEL", 'navy'),
                            self::n('o_sofor', 'ŞOFÖR', 'navy'),
                            self::n('o_sekreter', "TIBBİ\nSEKRETER", 'navy'),
                        ]),
                    ]),
                ]),
            ]),
        ]);
    }
}
