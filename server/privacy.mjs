import { digest, DEFAULT_PRIVACY_TEXT } from './store.mjs'

const defaultRussian = 'Ваши имя, фамилия, телефон и описание вопроса сохраняются в этой системе для организации приёма. Доступ имеют администратор и уполномоченные сотрудники соответствующего отдела. По личному ключу талона можно проверить запись и отменить её до начала приёма.'

export function currentPolicy(db) {
  const row = db.prepare('SELECT * FROM privacy_policies ORDER BY published_at DESC,rowid DESC LIMIT 1').get()
  if (row) return { version: row.version, text: row.text_kk, textRu: row.text_ru, publishedAt: row.published_at, approved: true }
  const legacy = db.prepare("SELECT value FROM app_settings WHERE key='privacyText'").get()?.value?.trim()
  const text = legacy || DEFAULT_PRIVACY_TEXT
  return { version: digest(text), text, textRu: text===DEFAULT_PRIVACY_TEXT?defaultRussian:'', publishedAt: null, approved: false }
}
