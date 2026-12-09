'use client';

import { Anchor, BookOpen, Check, Compass, Flag, Lock, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  STORY_CHAPTERS,
  storyAllies,
  storyChapter,
  storyCommission,
  storyEnding,
  storyObjectives,
  storyOffer,
  type StoryCampaign,
  type StoryOfferId,
} from '../lib/harbor-story';
import { GEM_COLORS, GEM_NAMES, prestige } from '../lib/duel';
import '../app/harbor-story.css';

function StoryPortrait({ index }: { index: number }) {
  return (
    <span
      aria-hidden="true"
      className="story-portrait"
      style={{ backgroundPosition: `${((index % 4) * 100) / 3}% ${index < 4 ? 0 : 100}%` }}
    />
  );
}

function objectiveText(campaign: StoryCampaign) {
  return storyObjectives(campaign)
    .map(({ label, target }) => (target === 1 ? label : `${label} ${target}`))
    .join(' · ');
}

function allianceText(campaign: StoryCampaign) {
  const { dock, court } = storyAllies(campaign);
  if (!dock && !court) return '';
  return [dock > 0 && '船队支援 +1 蓝宝石', court > 0 && '议事厅支援 +1 特权']
    .filter(Boolean)
    .join(' · ');
}

export function StoryChapterScreen({
  campaign,
  onBegin,
  onResume,
  onRestart,
}: {
  campaign: StoryCampaign;
  onBegin: (id: StoryOfferId) => void;
  onResume: () => void;
  onRestart: () => void;
}) {
  const chapter = storyChapter(campaign);
  const ending = storyEnding(campaign);
  const [selectedId, setSelectedId] = useState<StoryOfferId | null>(null);
  const answer = chapter.offers.find((option) => option.id === selectedId);
  const resumeLabel = {
    briefing: '',
    playing: '继续当前交易',
    won: '查看章末线索',
    lost: '查看本章结果',
    ending: '',
  }[campaign.stage];
  const allies = allianceText(campaign);
  return (
    <main className={`story-scene story-chapter-${campaign.chapter + 1}`}>
      <div className="story-scene-inner">
        <section className="story-chapter-intro" aria-labelledby="story-chapter-title">
          <div className="story-location">
            <Compass size={17} aria-hidden="true" /> {chapter.location}
          </div>
          <h1 id="story-chapter-title">{ending?.title ?? chapter.title}</h1>
          <p>{ending?.text ?? chapter.intro}</p>
          <ol className="story-route" aria-label="战役章节">
            {STORY_CHAPTERS.map(({ title }, index) => (
              <li
                key={title}
                className={
                  ending || index < campaign.chapter
                    ? 'complete'
                    : index === campaign.chapter
                      ? 'current'
                      : ''
                }
                aria-current={!ending && index === campaign.chapter ? 'step' : undefined}
              >
                <span>
                  {ending || index < campaign.chapter ? (
                    <Check size={15} />
                  ) : index > campaign.chapter ? (
                    <Lock size={13} />
                  ) : (
                    <Compass size={16} />
                  )}
                </span>
                {title}
              </li>
            ))}
          </ol>
        </section>
        <section className="story-briefing" aria-label="章节任务">
          {ending ? (
            <>
              <div className="story-ending-mark" aria-hidden="true">
                <Sparkles size={38} />
              </div>
              <h2>航灯已重燃</h2>
              <ol className="story-ending-route" aria-label="沿途选择">
                {campaign.completed.map((id, index) => (
                  <li key={STORY_CHAPTERS[index].id}>
                    <strong>{STORY_CHAPTERS[index].title}</strong>
                    <span>
                      {STORY_CHAPTERS[index].offers.find((offer) => offer.id === id)?.title}
                    </span>
                  </li>
                ))}
              </ol>
              <button className="story-submit" onClick={onRestart}>
                <Anchor size={17} /> 开启新航程
              </button>
            </>
          ) : (
            <>
              <div className="story-dialogue">
                <StoryPortrait index={chapter.opponent.portrait} />
                <div>
                  <span>{chapter.opponent.name}</span>
                  <blockquote>“{chapter.opponent.line}”</blockquote>
                </div>
              </div>
              <div className="story-brief-objective">
                <Flag size={19} aria-hidden="true" />
                <div>
                  <strong>{objectiveText(campaign)}</strong>
                  <p>
                    限 {chapter.limit} 个自己的回合。对手先达 {chapter.rivalPrestige}{' '}
                    声望也会结束交易。
                  </p>
                  {campaign.chapter > 0 && (
                    <p>
                      开局继承所选阵营的工坊折扣
                      {campaign.chapter === 2 ? '，工匠另备一颗珍珠。' : '。'}
                    </p>
                  )}
                </div>
              </div>
              {allies && campaign.stage === 'briefing' && (
                <p className="story-reputation">{allies}</p>
              )}
              {resumeLabel ? (
                <button className="story-submit" onClick={onResume}>
                  <BookOpen size={17} /> {resumeLabel}
                </button>
              ) : (
                <>
                  <div className="story-choices" role="group" aria-label="选择你的承诺">
                    {chapter.offers.map((option) => (
                      <button
                        type="button"
                        key={option.id}
                        aria-pressed={selectedId === option.id}
                        onClick={() => setSelectedId(option.id)}
                      >
                        <StoryPortrait index={option.portrait} />
                        <span>
                          <strong>{option.title}</strong>
                          <span>
                            {option.speaker} · {option.objective}
                          </span>
                          <small>{option.perk}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  {answer && (
                    <p className="story-choice-line" aria-live="polite">
                      “{answer.line}”
                    </p>
                  )}
                  <button
                    className="story-submit"
                    disabled={!answer}
                    onClick={() => answer && onBegin(answer.id)}
                  >
                    <Sparkles size={17} /> 接下委托
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export function StoryDuelHud({
  campaign,
  onJournal,
  onCommission,
}: {
  campaign: StoryCampaign;
  onJournal: () => void;
  onCommission: () => void;
}) {
  const chapter = storyChapter(campaign);
  const left = Math.max(0, chapter.limit - campaign.stats.turns);
  const rival = campaign.game?.players[1];
  const rivalScore = rival ? prestige(rival) : 0;
  const commission = storyCommission(campaign);
  return (
    <section className="story-match-hud" aria-label="委托进度">
      <div className={left <= 2 ? 'story-match-title urgent' : 'story-match-title'}>
        <Compass size={20} aria-hidden="true" />
        <div>
          <strong>{chapter.title}</strong>
          <small>
            剩 {left} 回合 · 对手 {rivalScore}/{chapter.rivalPrestige} 声望
          </small>
        </div>
      </div>
      <div className="story-hud-progress" role="list">
        {storyObjectives(campaign).map(({ label, current, target }) => (
          <div key={label} className={current >= target ? 'complete' : ''} role="listitem">
            <span>{label}</span>
            <b>
              {current >= target ? <Check size={15} aria-label="已达成" /> : `${current}/${target}`}
            </b>
            <progress value={Math.min(current, target)} max={target} aria-label={label} />
          </div>
        ))}
      </div>
      <div className="story-hud-actions">
        {!commission.fulfilled && (
          <button
            type="button"
            className="story-commission-button"
            onClick={onCommission}
            data-available={commission.available}
          >
            <Flag size={16} /> {commission.available ? '交付委托' : '查看委托'}
          </button>
        )}
        <button type="button" className="story-journal-button" onClick={onJournal}>
          <BookOpen size={17} /> 手记
        </button>
      </div>
    </section>
  );
}

export function StoryJournal({ campaign }: { campaign: StoryCampaign }) {
  const chapter = storyChapter(campaign);
  const offer = storyOffer(campaign);
  return (
    <div className="story-log">
      <div className="story-log-entry">
        <Compass size={21} aria-hidden="true" />
        <div>
          <h3>{chapter.title}</h3>
          <p>{chapter.intro}</p>
        </div>
      </div>
      <div className="story-log-entry">
        <Flag size={21} aria-hidden="true" />
        <div>
          <h3>{objectiveText(campaign)}</h3>
          <p>
            在 {chapter.limit} 个自己的回合内完成目标，并留意对手的 {chapter.rivalPrestige}{' '}
            声望期限。
          </p>
          <p>购买卡牌与交付都用同一个钱袋。交付是在主要行动前，交了仍能拿取宝石或购买。</p>
        </div>
      </div>
      {offer && (
        <div className="story-log-entry">
          <Anchor size={21} aria-hidden="true" />
          <div>
            <h3>{offer.title}</h3>
            <p>{offer.perk}</p>
            <p>{storyCommission(campaign).reason}</p>
          </div>
        </div>
      )}
      {STORY_CHAPTERS.slice(0, campaign.chapter).map(({ clue, reveal }) => (
        <div className="story-log-entry" key={clue}>
          <Check size={21} aria-hidden="true" />
          <div>
            <h3>{clue}</h3>
            <p>{reveal}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StoryCommission({
  campaign,
  onDeliver,
}: {
  campaign: StoryCampaign;
  onDeliver: () => void;
}) {
  const offer = storyOffer(campaign);
  const commission = storyCommission(campaign);
  if (!offer) return null;
  return (
    <div className="story-delivery">
      <div className="story-dialogue">
        <StoryPortrait index={offer.portrait} />
        <div>
          <span>{offer.speaker}</span>
          <blockquote>“{offer.line}”</blockquote>
        </div>
      </div>
      <ul className="story-delivery-gems" aria-label="交付所需宝石">
        {commission.cost.map((amount, color) => {
          if (!amount) return null;
          const held = campaign.game?.players[0].tokens[color] ?? 0;
          return (
            <li key={color}>
              <span style={{ color: GEM_COLORS[color] }}>◆</span>
              {GEM_NAMES[color]}{' '}
              <b>
                {held}/{amount}
              </b>
            </li>
          );
        })}
      </ul>
      <p>{commission.reason}</p>
      <button className="story-submit" disabled={!commission.available} onClick={onDeliver}>
        <Flag size={17} /> 确认交付
      </button>
    </div>
  );
}

export function StoryOutcome({
  chapter,
  title,
  text,
  detail,
  portrait,
  failed,
  nextLabel,
  onNext,
  onLeave,
}: {
  chapter: StoryCampaign['chapter'];
  title: string;
  text: string;
  detail?: string;
  portrait: number;
  failed: boolean;
  nextLabel: string;
  onNext: () => void;
  onLeave: () => void;
}) {
  return (
    <div className={`story-outcome story-chapter-${chapter + 1}${failed ? ' failed' : ''}`}>
      <div className="story-result-art">
        <StoryPortrait index={portrait} />
      </div>
      <div className="story-result-copy">
        <h3>{title}</h3>
        <p>{text}</p>
        {detail && <p className="story-result-detail">{detail}</p>}
      </div>
      <div className="d-modal-actions">
        <button className="d-secondary" onClick={onLeave}>
          返回战役地图
        </button>
        <button className="story-submit" onClick={onNext}>
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
