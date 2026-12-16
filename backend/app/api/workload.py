from collections import defaultdict
from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile

from docx import Document
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from app.api.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/workload", tags=["Workload"])
TEMPLATE_ID = "workload-docx-v1"
HEADERS = ("Преподаватель", "Дисциплина", "Группа", "Курс", "Часы", "Пар в неделю")


@router.get("/templates")
async def list_templates(current_user: Annotated[User, Depends(get_current_user)]):
    return [{"id": TEMPLATE_ID, "name": "Сводная ведомость нагрузки"}]


@router.post("/generate")
async def generate_workload(
    current_user: Annotated[User, Depends(get_current_user)],
    file: UploadFile = File(...),
    template_id: str = Form(...),
):
    if template_id != TEMPLATE_ID:
        raise HTTPException(status_code=422, detail="Неизвестный шаблон ведомости")
    if not file.filename or not file.filename.lower().endswith(".txt"):
        raise HTTPException(status_code=422, detail="Загрузите TXT-файл с разделителем TAB")
    raw = await file.read(10 * 1024 * 1024 + 1)
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Максимальный размер файла — 10 МБ")
    if not raw:
        raise HTTPException(status_code=422, detail="Файл пуст")
    try:
        content = raw.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise HTTPException(status_code=422, detail="Файл должен быть в кодировке UTF-8") from error
    lines = [line for line in content.splitlines() if line.strip()]
    if not lines:
        raise HTTPException(status_code=422, detail="Файл не содержит строк с данными")
    rows = []
    for number, line in enumerate(lines, start=1):
        columns = [value.strip() for value in line.split("\t")]
        if columns[0].casefold() == "итого":
            continue
        if len(columns) != 6 or not all(columns):
            raise HTTPException(status_code=422, detail=f"Строка {number}: требуется ровно 6 заполненных столбцов, разделённых TAB")
        rows.append(dict(zip(HEADERS, columns)))
    rows = [row for row in rows if row[HEADERS[0]].casefold() != HEADERS[0].casefold()]
    if not rows:
        raise HTTPException(status_code=422, detail="Нет строк с данными преподавателей")

    teachers: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in rows:
        teachers[row[HEADERS[0]]].append(row)

    output = BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED) as archive:
        for teacher, assignments in teachers.items():
            document = Document()
            document.add_heading("Сводная ведомость учебной нагрузки", 0)
            document.add_paragraph(f"Преподаватель: {teacher}")
            table = document.add_table(rows=1, cols=5)
            table.style = "Table Grid"
            for cell, title in zip(table.rows[0].cells, ("Дисциплина", "Группа", "Курс", "Часы", "Пар в неделю")):
                cell.text = title
            for assignment in assignments:
                for cell, key in zip(table.add_row().cells, HEADERS[1:]):
                    cell.text = assignment[key]
            docx = BytesIO()
            document.save(docx)
            safe_name = "".join(char for char in teacher if char.isalnum() or char in " -_").strip() or "Преподаватель"
            archive.writestr(f"{safe_name}.docx", docx.getvalue())
    output.seek(0)
    return StreamingResponse(output, media_type="application/zip", headers={"Content-Disposition": "attachment; filename=workload.zip"})
