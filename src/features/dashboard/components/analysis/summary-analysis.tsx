// src/features/dashboard/components/analysis/summary-analysis.tsx

import { useMemo } from "react";
import { AssetData } from "../../../../types/dashboard";
import { IndicatorConfig } from "../../../../utils/financial";
import { scoreAssetSummary } from "../../lib/summary-scoring";
import {
    BrainCircuit, DollarSign, Shield, TrendingUp, Zap,
    ThumbsUp, ThumbsDown, AlertTriangle, CheckCircle, Info,
    ArrowUpRight, ArrowDownRight, Minus, Sparkles
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../components/ui/card";
import { Badge } from "../../../../components/ui/badge";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import WinnerCard from "./summary/winner-card";
import CategoryLeaders from "./summary/category-leaders";
import RankingList from "./summary/ranking-list";
import { calculateTargetPotential } from "../../../../utils/financial-target";

interface SummaryAnalysisProps {
    assets: AssetData[];
    indicatorConfig: IndicatorConfig;
}

interface AssetProfile {
    symbol: string;
    companyName: string;
    score: number;
    riskLevel: 'low' | 'medium' | 'high';
    recommendation: string;
    strengths: string[];
    weaknesses: string[];
    reasons: string[];
    sector: string;
    price: number | null;
    currency: string;
    changePercent: number | null;
    marketCap: number | null;
    coverage: number;
    trailingPE: number | null;
    forwardPE: number | null;
    forwardEPS: number | null;
    targetUpsidePct: number | null;
    verdict: 'positive' | 'neutral' | 'negative';
    verdictText: string;
}

const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.08, delayChildren: 0.1 },
    },
};

const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { type: "spring", stiffness: 350, damping: 25 },
    },
};

function formatCurrency(value: number | null, currency: string): string {
    if (value === null || !Number.isFinite(value) || value <= 0) return '—';
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: /^[A-Z]{3}$/.test(currency) ? currency : 'USD',
        maximumFractionDigits: 2,
    }).format(value);
}

function formatMarketCap(value: number | null): string {
    if (value === null || !Number.isFinite(value) || value <= 0) return '—';
    if (Math.abs(value) >= 1e12) return `$${(value / 1e12).toFixed(1)}T`;
    if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    return `$${value.toFixed(0)}`;
}

function getVerdictConfig(verdict: 'positive' | 'neutral' | 'negative') {
    const configs = {
        positive: {
            icon: <ThumbsUp className="w-4 h-4" />,
            label: "Señales favorables",
            className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
            barColor: "bg-emerald-500",
        },
        neutral: {
            icon: <Minus className="w-4 h-4" />,
            label: "Señales mixtas",
            className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
            barColor: "bg-amber-500",
        },
        negative: {
            icon: <ThumbsDown className="w-4 h-4" />,
            label: "Señales de riesgo",
            className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
            barColor: "bg-red-500",
        },
    };
    return configs[verdict];
}

/** Beginner-friendly overview of available signals and their coverage. */
function PanoramicOverview({ profiles, totalAssets }: { profiles: AssetProfile[]; totalAssets: number }) {
    const positiveCount = profiles.filter(p => p.verdict === 'positive').length;
    const neutralCount = profiles.filter(p => p.verdict === 'neutral').length;
    const negativeCount = profiles.filter(p => p.verdict === 'negative').length;

    const overallHealth = positiveCount > negativeCount ? 'good' : negativeCount > positiveCount ? 'poor' : 'mixed';
    const overallConfig = {
        good: { label: "Predominan señales favorables", icon: <CheckCircle className="w-5 h-5" />, color: "text-emerald-600 dark:text-emerald-400" },
        mixed: { label: "Señales mixtas", icon: <Info className="w-5 h-5" />, color: "text-amber-600 dark:text-amber-400" },
        poor: { label: "Predominan señales de riesgo", icon: <AlertTriangle className="w-5 h-5" />, color: "text-red-600 dark:text-red-400" },
    };
    const overall = overallConfig[overallHealth];

    return (
        <motion.div variants={itemVariants}>
            <Card className="border-primary/20 overflow-hidden">
                {/* Header with gradient accent */}
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent" />
                    <CardHeader className="relative p-4 sm:p-6 pb-3">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="p-2 bg-primary/10 rounded-xl">
                                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg sm:text-xl heading-premium">Síntesis Comparativa IA</CardTitle>
                                    <CardDescription className="text-xs sm:text-sm">
                                        Lectura orientativa de {totalAssets} activos con datos disponibles
                                    </CardDescription>
                                </div>
                            </div>
                            <div className={`flex items-center gap-2 text-sm font-semibold ${overall.color}`}>
                                {overall.icon}
                                <span>{overall.label}</span>
                            </div>
                        </div>
                    </CardHeader>
                </div>

                <CardContent className="p-4 sm:p-6 pt-2 space-y-5">
                    {/* Health summary bar */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Lectura orientativa de los activos</span>
                            <span>{totalAssets} activos analizados</span>
                        </div>
                        <div className="flex h-3 rounded-full overflow-hidden bg-muted/50 gap-0.5">
                            {positiveCount > 0 && (
                                <motion.div
                                    className="bg-emerald-500 rounded-l-full"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(positiveCount / totalAssets) * 100}%` }}
                                    transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                                />
                            )}
                            {neutralCount > 0 && (
                                <motion.div
                                    className="bg-amber-500"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(neutralCount / totalAssets) * 100}%` }}
                                    transition={{ duration: 0.8, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                                />
                            )}
                            {negativeCount > 0 && (
                                <motion.div
                                    className="bg-red-500 rounded-r-full"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(negativeCount / totalAssets) * 100}%` }}
                                    transition={{ duration: 0.8, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
                                />
                            )}
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                Bien ({positiveCount})
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                Regular ({neutralCount})
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                                Débil ({negativeCount})
                            </span>
                        </div>
                    </div>

                    {/* Individual asset cards */}
                    <div className="space-y-3">
                        <AnimatePresence>
                            {profiles.map((profile, index) => {
                                const verdictConfig = getVerdictConfig(profile.verdict);
                                return (
                                    <motion.div
                                        key={profile.symbol}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.2 + index * 0.08, type: "spring", stiffness: 350, damping: 25 }}
                                        className="p-3 sm:p-4 rounded-xl border bg-card/50 hover:bg-card/80 transition-colors"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            {/* Asset identity */}
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className={`w-1 h-12 rounded-full shrink-0 ${verdictConfig.barColor}`} />
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-base">{profile.symbol}</span>
                                                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${verdictConfig.className}`}>
                                                            {verdictConfig.icon}
                                                            <span className="ml-1">{verdictConfig.label}</span>
                                                        </Badge>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground truncate">
                                                        {profile.companyName} · {profile.sector}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Price & change */}
                                            <div className="flex items-center gap-4 shrink-0 pl-4 sm:pl-0">
                                                <div className="text-right">
                                                    <div className="font-bold text-sm tabular-nums">{formatCurrency(profile.price, profile.currency)}</div>
                                                    <div className={`flex items-center gap-0.5 text-xs font-medium ${profile.changePercent === null ? 'text-muted-foreground' : profile.changePercent >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                                        {profile.changePercent === null
                                                            ? 'Variación s/d'
                                                            : <>{profile.changePercent >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{Math.abs(profile.changePercent).toFixed(2)}%</>}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-xs text-muted-foreground">Cap. bursátil</div>
                                                    <div className="text-xs font-semibold">{formatMarketCap(profile.marketCap)}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-xs text-muted-foreground">Score</div>
                                                    <div className="text-sm font-bold text-primary tabular-nums">{profile.score}<span className="text-[10px] text-muted-foreground">/100</span></div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-muted/30 p-2 text-xs sm:grid-cols-4">
                                            {profile.trailingPE != null && <div><span className="text-muted-foreground">PER</span><div className="font-semibold tabular-nums">{profile.trailingPE.toFixed(2)}</div></div>}
                                            {profile.forwardPE != null && <div><span className="text-muted-foreground">PER forward</span><div className="font-semibold tabular-nums">{profile.forwardPE.toFixed(2)}</div></div>}
                                            {profile.forwardEPS != null && <div><span className="text-muted-foreground">EPS forward</span><div className="font-semibold tabular-nums">{profile.forwardEPS.toFixed(2)} {profile.currency}</div></div>}
                                            {profile.targetUpsidePct != null && <div><span className="text-muted-foreground">Potencial objetivo</span><div className="font-semibold tabular-nums">{profile.targetUpsidePct > 0 ? '+' : ''}{profile.targetUpsidePct.toFixed(1)}%</div></div>}
                                            {profile.coverage > 0 && <div><span className="text-muted-foreground">Cobertura</span><div className="font-semibold tabular-nums">{profile.coverage}%</div></div>}
                                        </div>

                                        {/* Verdict explanation */}
                                        <div className="mt-3 pt-3 border-t border-dashed">
                                            <p className="text-xs text-foreground/70 leading-relaxed italic">
                                                "{profile.verdictText}"
                                            </p>
                                            <div className="flex flex-wrap gap-1.5 mt-2">
                                                {profile.strengths.map((s, i) => (
                                                    <Badge key={`s-${i}`} variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                                                        <CheckCircle className="w-2.5 h-2.5 mr-0.5" />
                                                        {s}
                                                    </Badge>
                                                ))}
                                                {profile.weaknesses.map((w, i) => (
                                                    <Badge key={`w-${i}`} variant="secondary" className="text-[10px] bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
                                                        <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />
                                                        {w}
                                                    </Badge>
                                                ))}
                                            </div>
                                            <details className="mt-3 text-xs">
                                                <summary className="cursor-pointer font-medium text-primary">Ver señales consideradas ({profile.reasons.length})</summary>
                                                <ul className="mt-2 space-y-1.5 pl-4 text-muted-foreground">
                                                    {profile.reasons.map((reason, reasonIndex) => (
                                                        <li key={`${profile.symbol}-reason-${reasonIndex}`} className="list-disc">{reason}</li>
                                                    ))}
                                                </ul>
                                            </details>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

export default function SummaryAnalysis({ assets, indicatorConfig }: SummaryAnalysisProps) {
    const scoredAssets = useMemo(
        () => assets.map((asset) => ({ asset, summary: scoreAssetSummary(asset) })),
        [assets],
    );
    const analysisAssets = useMemo(
        () => scoredAssets.filter(({ summary }) => summary.coverage > 0).map(({ asset }) => asset),
        [scoredAssets],
    );
    const fallbackAssets = useMemo(
        () => scoredAssets.filter(({ summary }) => summary.coverage === 0).map(({ asset }) => asset),
        [scoredAssets],
    );
    const analysis = useMemo(() => {
        if (analysisAssets.length < 1) return null;

        const categories = {
            valuation: {
                label: "Valoración",
                metrics: ['PER', 'forwardPER', 'evToEbitda', 'priceToBook', 'pfc_ratio'],
                weight: 0.3,
                icon: <DollarSign className="w-5 h-5" />
            },
            profitability: {
                label: "Calidad y Rentabilidad",
                metrics: ['roe', 'roic', 'operatingMargin', 'grossMargin'],
                weight: 0.3,
                icon: <TrendingUp className="w-5 h-5" />
            },
            financial_health: {
                label: "Salud Financiera",
                metrics: ['netDebtToEBITDA', 'currentRatio'],
                weight: 0.2,
                icon: <Shield className="w-5 h-5" />
            },
            momentum: {
                label: "Potencial y Momento",
                metrics: ['upsidePotential', 'relativeVolume'],
                weight: 0.2,
                icon: <Zap className="w-5 h-5" />
            }
        };

        const scored = scoredAssets.filter(({ summary }) => summary.coverage > 0);
        const rankedAssets = scored
            .map(({ asset, summary }) => ({
                asset,
                score: summary.score,
                coverage: summary.coverage,
                details: summary.categoryScores,
            }))
            .sort((left, right) => right.score - left.score);

        const categoryWinners: Record<string, { symbol: string; score: number; metrics: string[] }> = {};
        Object.keys(categories).forEach(catKey => {
            const availableScores = rankedAssets.flatMap(item => {
                const catScore = item.details[catKey as keyof typeof item.details];
                return catScore === null ? [] : [{ item, catScore }];
            });
            if (availableScores.length === 0) return;

            let winner = availableScores[0].item;
            let maxVal = availableScores[0].catScore;
            availableScores.forEach(({ item, catScore }) => {
                if (catScore > maxVal) {
                    maxVal = catScore;
                    winner = item;
                }
            });
            categoryWinners[catKey] = {
                symbol: winner.asset.profile.symbol,
                score: Math.round(maxVal),
                metrics: categories[catKey as keyof typeof categories].metrics
            };
        });

        const assetProfiles: AssetProfile[] = scored.map(({ asset, summary }) => {
            const latestRatio = [...asset.ratios].sort((left, right) => Date.parse(right.date) - Date.parse(left.date))[0];
            const debt = latestRatio?.debtToEquityRatio;
            const beta = asset.profile.beta;
            const riskLevel: AssetProfile['riskLevel'] =
                (typeof debt === 'number' && debt > 2.5) || beta > 1.8
                    ? 'high'
                    : typeof debt === 'number' && debt < 0.8 && beta < 1.1
                        ? 'low'
                        : 'medium';
            const rawPrice = asset.quote?.price > 0
                ? asset.quote.price
                : asset.profile?.price;
            const price = typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice > 0
                ? rawPrice
                : null;
            const rawTarget = asset.priceTargetConsensus?.targetConsensus;
            const target = typeof rawTarget === 'number' && Number.isFinite(rawTarget) && rawTarget > 0
                ? rawTarget
                : null;
            const rawMarketCap = asset.quote?.marketCap > 0
                ? asset.quote.marketCap
                : asset.profile?.marketCap;
            const marketCap = typeof rawMarketCap === 'number' && Number.isFinite(rawMarketCap) && rawMarketCap > 0
                ? rawMarketCap
                : null;
            const rawChange = asset.quote?.changePercentage ?? asset.profile?.changePercentage;
            const changePercent = price !== null && typeof rawChange === 'number' && Number.isFinite(rawChange)
                ? rawChange
                : null;

            return {
                symbol: asset.profile.symbol,
                companyName: asset.profile.companyName || asset.profile.symbol,
                score: summary.score,
                riskLevel,
                recommendation: summary.verdictText,
                strengths: summary.strengths,
                weaknesses: summary.weaknesses,
                reasons: summary.reasons,
                sector: asset.profile.sector || 'Sector sin dato',
                price,
                currency: asset.profile.currency || 'USD',
                changePercent,
                marketCap,
                coverage: summary.coverage,
                trailingPE: asset.quote?.pe && asset.quote.pe > 0 ? asset.quote.pe : null,
                forwardPE: asset.quote?.forwardPE && asset.quote.forwardPE > 0 ? asset.quote.forwardPE : null,
                forwardEPS: asset.quote?.forwardEPS && asset.quote.forwardEPS > 0 ? asset.quote.forwardEPS : null,
                targetUpsidePct: calculateTargetPotential(price, target),
                verdict: summary.verdict,
                verdictText: summary.verdictText,
            };
        });

        return { rankedAssets, categoryWinners, categories, assetProfiles };

    }, [analysisAssets.length, scoredAssets]);

    // Empty / single state — still show the panoramic view for a single asset
    if (!analysis) {
        return (
            <Card>
                <CardHeader className="flex flex-row items-center gap-2 sm:gap-3 p-4 sm:p-6">
                    <BrainCircuit className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                    <div>
                        <CardTitle className="text-lg sm:text-xl">Síntesis Comparativa IA</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">
                            Puntaje orientativo basado en los datos disponibles; no es una recomendación de inversión.
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="text-center text-muted-foreground py-8 sm:py-10 px-4 text-sm sm:text-base">
                    {fallbackAssets.length > 0 ? (
                        <div className="space-y-2">
                            <p>No hay métricas suficientes para generar el ranking fundamental.</p>
                            {fallbackAssets.map(asset => (
                                <p key={asset.profile.symbol} className="font-medium">
                                    {asset.profile.symbol}: {asset.profile.companyName}
                                    {asset.quote.price > 0 && Number.isFinite(asset.quote.price) && ` · ${asset.profile.currency || 'USD'} ${asset.quote.price.toFixed(2)}`}
                                    {asset.quote.pe != null && Number.isFinite(asset.quote.pe) && ` · PER ${asset.quote.pe.toFixed(2)}`}
                                    {asset.quote.forwardPE != null && Number.isFinite(asset.quote.forwardPE) && ` · PER forward ${asset.quote.forwardPE.toFixed(2)}`}
                                    {asset.quote.forwardEPS != null && Number.isFinite(asset.quote.forwardEPS) && ` · EPS forward ${asset.quote.forwardEPS.toFixed(2)}`}
                                    {asset.priceTargetConsensus.targetConsensus > 0 && Number.isFinite(asset.priceTargetConsensus.targetConsensus) && ` · Objetivo ${asset.profile.currency} ${asset.priceTargetConsensus.targetConsensus.toFixed(2)}`}
                                </p>
                            ))}
                        </div>
                    ) : (
                        <p>Seleccioná al menos un activo para generar el análisis inteligente.</p>
                    )}
                </CardContent>
            </Card>
        );
    }

    const winner = analysis.rankedAssets[0];
    const winnerProfile = analysis.assetProfiles.find(p => p.symbol === winner.asset.profile.symbol);

    if (!winnerProfile) return null;

    return (
        <motion.section
            className="space-y-4 sm:space-y-5"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            {/* 1. Panoramic Overview — THE main beginner-friendly section */}
            <PanoramicOverview
                profiles={analysis.assetProfiles}
                totalAssets={analysisAssets.length}
            />
            {fallbackAssets.length > 0 && (
                <Card>
                    <CardContent className="p-4 text-sm">
                        <p className="font-medium">Sin métricas suficientes para puntuar</p>
                        <p className="mt-1 text-muted-foreground">
                            No se incluyen en el ranking: {fallbackAssets.map(asset => asset.profile.symbol).join(', ')}.
                            Revisá la pestaña Fundamentales; la disponibilidad depende de los datos publicados por cada empresa.
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* 2. Winner card — only when there are 2+ assets to compare */}
            {analysisAssets.length >= 2 && (
                <motion.div variants={itemVariants}>
                    <WinnerCard
                        symbol={winner.asset.profile.symbol}
                        companyName={winner.asset.profile.companyName}
                        score={winner.score}
                        coverage={winnerProfile.coverage}
                        recommendation={winnerProfile.recommendation}
                        riskLevel={winnerProfile.riskLevel}
                        strengths={winnerProfile.strengths}
                    />
                </motion.div>
            )}

            {/* 3. Category Leaders + Ranking — only when there are 2+ assets */}
            {analysisAssets.length >= 2 && (
                <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    <CategoryLeaders
                        categoryWinners={analysis.categoryWinners}
                        categories={analysis.categories}
                        assets={analysisAssets}
                        indicatorConfig={indicatorConfig}
                    />
                    <RankingList rankedAssets={analysis.rankedAssets} />
                </motion.div>
            )}
            <p className="text-center text-xs text-muted-foreground">
                Síntesis generada sobre datos fundamentales disponibles al momento de consulta. No constituye recomendación de inversión.
            </p>
        </motion.section>
    );
}