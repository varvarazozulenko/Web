import asyncio
import html
import logging
import sqlite3
from datetime import datetime

from aiogram import Bot, Dispatcher, F
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, Message, ReplyKeyboardMarkup, ReplyKeyboardRemove
from config import settings

BOT_TOKEN = settings.bot_token
ADMIN_ID = settings.admin_id
DB_FILE = settings.db_file


def db():
    c = sqlite3.connect(DB_FILE)
    c.row_factory = sqlite3.Row
    return c


def init_db():
    c = db()
    c.execute('''CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        group_name TEXT NOT NULL,
        message_text TEXT NOT NULL,
        created_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new'
    )''')
    c.commit(); c.close()


def save_message(user_id, group_name, text):
    c = db()
    cur = c.execute('INSERT INTO messages (user_id, group_name, message_text, created_at) VALUES (?, ?, ?, ?)',
                    (user_id, group_name, text, datetime.now().strftime('%d.%m.%Y %H:%M')))
    mid = cur.lastrowid
    c.commit(); c.close()
    return mid


def get_message(mid):
    c = db(); row = c.execute('SELECT * FROM messages WHERE id=?', (mid,)).fetchone(); c.close(); return row


def get_messages(status=None, limit=20, offset=0):
    c = db()
    if status:
        rows = c.execute('SELECT * FROM messages WHERE status=? ORDER BY id DESC LIMIT ? OFFSET ?', (status, limit, offset)).fetchall()
    else:
        rows = c.execute('SELECT * FROM messages ORDER BY id DESC LIMIT ? OFFSET ?', (limit, offset)).fetchall()
    c.close(); return rows


def count_messages(status=None):
    c = db()
    n = c.execute('SELECT COUNT(*) FROM messages' if status is None else 'SELECT COUNT(*) FROM messages WHERE status=?', (() if status is None else (status,))).fetchone()[0]
    c.close(); return n


def set_status(mid, status):
    c = db(); c.execute('UPDATE messages SET status=? WHERE id=?', (status, mid)); c.commit(); c.close()

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher(storage=MemoryStorage())

class StudentForm(StatesGroup):
    waiting_for_group = State()
    waiting_for_message = State()

class AdminReplyForm(StatesGroup):
    waiting_for_reply = State()

student_keyboard = ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text='✉️ Написать ещё')]], resize_keyboard=True)
admin_keyboard = ReplyKeyboardMarkup(keyboard=[
    [KeyboardButton(text='📨 Новые'), KeyboardButton(text='📋 Все сообщения')],
    [KeyboardButton(text='📊 Статистика'), KeyboardButton(text='ℹ️ Помощь')]
], resize_keyboard=True)


def is_admin(message):
    return message.from_user is not None and message.from_user.id == ADMIN_ID


def msg_keyboard(mid):
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='✅ Прочитано', callback_data=f'read:{mid}'), InlineKeyboardButton(text='💬 Ответить', callback_data=f'reply:{mid}')],
        [InlineKeyboardButton(text='🗄 Архив', callback_data=f'archive:{mid}')]
    ])


def nav_keyboard(page, status):
    buttons = []
    if page > 0:
        buttons.append(InlineKeyboardButton(text='⬅️ Назад', callback_data=f'page:{status or "all"}:{page-1}'))
    if get_messages(status, 20, (page+1)*20):
        buttons.append(InlineKeyboardButton(text='➡️ Далее', callback_data=f'page:{status or "all"}:{page+1}'))
    return InlineKeyboardMarkup(inline_keyboard=[buttons]) if buttons else None


async def show_admin_panel(message):
    await message.answer('👩‍🏫 <b>Панель тьютора</b>\n\n📨 <b>Новые</b> — непрочитанные сообщения.\n📋 <b>Все сообщения</b> — вся история.\n📊 <b>Статистика</b> — количество сообщений.\n\nИмя, username и Telegram ID студента в панели не показываются.', parse_mode='HTML', reply_markup=admin_keyboard)


async def show_messages(target, status=None, page=0):
    rows = get_messages(status, 20, page*20)
    title = {None:'📋 Все сообщения', 'new':'📨 Новые сообщения', 'read':'✅ Прочитанные', 'archived':'🗄 Архив'}.get(status, '📋 Сообщения')
    if not rows:
        await target.answer(f'<b>{title}</b>\n\nСообщений нет.', parse_mode='HTML', reply_markup=admin_keyboard); return
    await target.answer(f'<b>{title}</b>\nСтраница {page+1}:', parse_mode='HTML')
    for row in rows:
        st = {'new':'🔴 Новое','read':'🟢 Прочитано','archived':'🗄 Архив'}.get(row['status'], row['status'])
        text = (f'━━━━━━━━━━━━━━━━\n📨 <b>Сообщение №{row["id"]}</b>\n\n'
                f'🎓 <b>Группа:</b> {html.escape(row["group_name"])}\n'
                f'🕐 <b>Дата:</b> {html.escape(row["created_at"])}\n'
                f'📌 <b>Статус:</b> {st}\n\n💬 <b>Сообщение:</b>\n{html.escape(row["message_text"])}\n━━━━━━━━━━━━━━━━')
        await target.answer(text, parse_mode='HTML', reply_markup=msg_keyboard(row['id']))
    nav = nav_keyboard(page, status)
    if nav: await target.answer('Перейти:', reply_markup=nav)


@dp.message(CommandStart())
async def start(message: Message, state: FSMContext):
    await state.clear()
    if is_admin(message):
        await show_admin_panel(message); return
    await message.answer('👋 Привет!\n\nЭто бот <b>«Вопрос тьютору»</b>.\n\nТы можешь анонимно задать вопрос, рассказать о проблеме или сообщить о важной ситуации.\n\nТьютор не увидит твоё имя, username или Telegram ID в сообщении.\n\nДля начала напиши свою учебную группу 👇', parse_mode='HTML', reply_markup=ReplyKeyboardRemove())
    await state.set_state(StudentForm.waiting_for_group)


@dp.message(StudentForm.waiting_for_group)
async def get_group(message: Message, state: FSMContext):
    if not message.text:
        await message.answer('Пожалуйста, напиши название группы текстом.'); return
    group = message.text.strip()
    if len(group) > 50:
        await message.answer('Название группы слишком длинное. Напиши ещё раз.'); return
    await state.update_data(group=group)
    await message.answer(f'🎓 Группа: <b>{html.escape(group)}</b>\n\nТеперь напиши сообщение для тьютора.', parse_mode='HTML')
    await state.set_state(StudentForm.waiting_for_message)


@dp.message(StudentForm.waiting_for_message)
async def get_student_message(message: Message, state: FSMContext):
    if not message.text:
        await message.answer('Пожалуйста, отправь сообщение текстом.'); return
    text = message.text.strip()
    if not text:
        await message.answer('Сообщение не должно быть пустым.'); return
    data = await state.get_data(); group = data.get('group', 'Не указана')
    mid = save_message(message.from_user.id, group, text)
    try:
        await bot.send_message(ADMIN_ID, f'📨 <b>НОВОЕ АНОНИМНОЕ СООБЩЕНИЕ</b>\n\n🆔 Сообщение №{mid}\n🎓 <b>Группа:</b> {html.escape(group)}\n\n💬 <b>Сообщение:</b>\n{html.escape(text)}', parse_mode='HTML', reply_markup=msg_keyboard(mid))
        await message.answer('✅ <b>Сообщение отправлено тьютору анонимно.</b>', parse_mode='HTML', reply_markup=student_keyboard)
        await state.clear()
    except Exception:
        logging.exception('Ошибка при отправке сообщения тьютору')
        await message.answer('⚠️ Сообщение сохранено, но сейчас не удалось доставить его тьютору. Попробуй ещё раз позже.', reply_markup=student_keyboard)


@dp.message(F.text == '✉️ Написать ещё')
async def write_again(message: Message, state: FSMContext):
    if is_admin(message): return
    await state.clear(); await message.answer('Хорошо 👍\n\nНапиши свою учебную группу:'); await state.set_state(StudentForm.waiting_for_group)


@dp.message(F.text == '📨 Новые')
async def admin_new(message: Message):
    if is_admin(message): await show_messages(message, 'new', 0)

@dp.message(F.text == '📋 Все сообщения')
async def admin_all(message: Message):
    if is_admin(message): await show_messages(message, None, 0)

@dp.message(F.text == '📊 Статистика')
async def admin_stats(message: Message):
    if not is_admin(message): return
    await message.answer(f'📊 <b>Статистика</b>\n\n📨 Всего: <b>{count_messages()}</b>\n🔴 Новых: <b>{count_messages("new")}</b>\n🟢 Прочитанных: <b>{count_messages("read")}</b>\n🗄 В архиве: <b>{count_messages("archived")}</b>', parse_mode='HTML', reply_markup=admin_keyboard)

@dp.message(F.text == 'ℹ️ Помощь')
async def admin_help(message: Message):
    if not is_admin(message): return
    await message.answer('ℹ️ <b>Помощь</b>\n\n📨 Новые — непрочитанные сообщения.\n📋 Все сообщения — история.\n📊 Статистика — количество.\n\nВ сообщении:\n✅ Прочитано — отметить как прочитанное.\n💬 Ответить — отправить ответ студенту через бота.\n🗄 Архив — убрать в архив.\n\nСтуденту не показывается твой Telegram-профиль.', parse_mode='HTML', reply_markup=admin_keyboard)


@dp.callback_query(F.data.startswith('read:'))
async def mark_read(callback: CallbackQuery):
    if callback.from_user.id != ADMIN_ID: await callback.answer('Нет доступа.', show_alert=True); return
    mid = int(callback.data.split(':')[1]);
    if not get_message(mid): await callback.answer('Сообщение не найдено.', show_alert=True); return
    set_status(mid, 'read'); await callback.answer('Отмечено как прочитанное.')
    try: await callback.message.edit_reply_markup(reply_markup=None)
    except Exception: pass

@dp.callback_query(F.data.startswith('archive:'))
async def archive(callback: CallbackQuery):
    if callback.from_user.id != ADMIN_ID: await callback.answer('Нет доступа.', show_alert=True); return
    mid = int(callback.data.split(':')[1]);
    if not get_message(mid): await callback.answer('Сообщение не найдено.', show_alert=True); return
    set_status(mid, 'archived'); await callback.answer('Сообщение в архиве.')
    try: await callback.message.edit_reply_markup(reply_markup=None)
    except Exception: pass

@dp.callback_query(F.data.startswith('reply:'))
async def start_reply(callback: CallbackQuery, state: FSMContext):
    if callback.from_user.id != ADMIN_ID: await callback.answer('Нет доступа.', show_alert=True); return
    mid = int(callback.data.split(':')[1]); row = get_message(mid)
    if not row: await callback.answer('Сообщение не найдено.', show_alert=True); return
    await state.set_state(AdminReplyForm.waiting_for_reply); await state.update_data(reply_message_id=mid)
    await callback.message.answer(f'💬 <b>Ответ на сообщение №{mid}</b>\n\nНапиши текст ответа. Студент получит его через бота и не увидит твой Telegram-профиль.\n\nДля отмены отправь /cancel.', parse_mode='HTML')
    await callback.answer()

@dp.message(AdminReplyForm.waiting_for_reply, Command('cancel'))
async def cancel_reply(message: Message, state: FSMContext):
    if not is_admin(message): return
    await state.clear(); await message.answer('❌ Ответ отменён.', reply_markup=admin_keyboard)

@dp.message(AdminReplyForm.waiting_for_reply)
async def send_reply(message: Message, state: FSMContext):
    if not is_admin(message): return
    if not message.text: await message.answer('Отправь ответ текстом.'); return
    data = await state.get_data(); mid = data.get('reply_message_id'); row = get_message(mid) if mid else None
    if not row:
        await state.clear(); await message.answer('Сообщение не найдено.', reply_markup=admin_keyboard); return
    try:
        await bot.send_message(row['user_id'], f'💬 <b>Ответ тьютора</b>\n\n{html.escape(message.text.strip())}', parse_mode='HTML')
        set_status(mid, 'read'); await message.answer('✅ Ответ отправлен студенту.', reply_markup=admin_keyboard)
    except Exception:
        logging.exception('Ошибка при отправке ответа студенту')
        await message.answer('❌ Не удалось отправить ответ. Возможно, студент заблокировал бота.', reply_markup=admin_keyboard)
    await state.clear()

@dp.callback_query(F.data.startswith('page:'))
async def page(callback: CallbackQuery):
    if callback.from_user.id != ADMIN_ID: await callback.answer('Нет доступа.', show_alert=True); return
    _, status_value, page_value = callback.data.split(':'); status = None if status_value == 'all' else status_value
    await callback.answer(); await show_messages(callback.message, status, int(page_value))

@dp.message(Command('admin'))
async def admin_command(message: Message):
    if not is_admin(message): await message.answer('Нет доступа.'); return
    await show_admin_panel(message)

@dp.message(Command('cancel'))
async def cancel(message: Message, state: FSMContext):
    await state.clear()
    if is_admin(message): await message.answer('❌ Действие отменено.', reply_markup=admin_keyboard)
    else: await message.answer('❌ Действие отменено. Используй /start, чтобы начать заново.')


async def main():
    logging.basicConfig(level=getattr(logging, settings.log_level))
    init_db()
    print('======================================')
    print('Бот запущен!')
    print(f'ID администратора: {ADMIN_ID}')
    print(f'База данных: {DB_FILE}')
    print('Остановить: Ctrl+C')
    print('======================================')
    await dp.start_polling(bot)

if __name__ == '__main__':
    asyncio.run(main())
