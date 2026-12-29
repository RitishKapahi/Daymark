from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

OUT = 'Daymark_Project_Overview.pdf'
NAVY = colors.HexColor('#173246')
TEAL = colors.HexColor('#3A8790')
MINT = colors.HexColor('#DDEFEF')
PALE = colors.HexColor('#F2F6F8')
INK = colors.HexColor('#233847')
MUTED = colors.HexColor('#5D7482')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='Cover', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=34, leading=38, textColor=colors.white, alignment=TA_LEFT, spaceAfter=13))
styles.add(ParagraphStyle(name='Deck', parent=styles['Normal'], fontSize=14, leading=20, textColor=colors.HexColor('#D8E8EE')))
styles.add(ParagraphStyle(name='Section', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=21, leading=25, textColor=NAVY, spaceBefore=8, spaceAfter=12))
styles.add(ParagraphStyle(name='Sub', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=12, leading=15, textColor=TEAL, spaceBefore=8, spaceAfter=5))
styles.add(ParagraphStyle(name='Body2', parent=styles['BodyText'], fontSize=10, leading=15, textColor=INK, spaceAfter=7))
styles.add(ParagraphStyle(name='Small2', parent=styles['BodyText'], fontSize=8.5, leading=12, textColor=MUTED))
styles.add(ParagraphStyle(name='Cell', parent=styles['BodyText'], fontSize=8.5, leading=12, textColor=INK))
styles.add(ParagraphStyle(name='CellHead', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=8.5, leading=12, textColor=colors.white))

def P(text, style='Body2'):
    return Paragraph(text, styles[style])

def footer(canvas, doc):
    canvas.saveState()
    w,h=letter
    if doc.page == 1:
        canvas.setFillColor(NAVY); canvas.rect(0,0,w,h,fill=1,stroke=0)
        canvas.setFillColor(TEAL); canvas.rect(0,0,12,h,fill=1,stroke=0)
        canvas.setFillColor(colors.HexColor('#37576A')); canvas.circle(w-55,90,125,fill=1,stroke=0)
        canvas.setFillColor(colors.HexColor('#4E8791')); canvas.circle(w-120,115,70,fill=1,stroke=0)
        canvas.setFillColor(colors.HexColor('#D9E9EE')); canvas.setFont('Helvetica-Bold',9)
        canvas.drawString(55,48,'RITISH KAPAHI   /   FULL-STACK WEB APPLICATION')
        canvas.setFont('Helvetica',8); canvas.drawRightString(w-44,48,'DAYMARK  /  01')
    else:
        canvas.setStrokeColor(colors.HexColor('#D7E2E7'));canvas.line(48,43,w-48,43)
        canvas.setFillColor(MUTED);canvas.setFont('Helvetica',8)
        canvas.drawString(48,29,'DAYMARK  /  PROJECT OVERVIEW')
        canvas.drawRightString(w-48,29,f'RITISH KAPAHI  /  {doc.page:02d}')
    canvas.restoreState()

doc=SimpleDocTemplate(OUT,pagesize=letter,rightMargin=48,leftMargin=48,topMargin=52,bottomMargin=58,title='Daymark Project Overview',author='Ritish Kapahi')
story=[]
cover=Table([[P('DAYMARK<br/><font size="12">TASK WORKSPACE</font>','Cover')],
             [P('A clear tour of the product, its architecture, and its engineering trade-offs.','Deck')],
             [Spacer(1,1)],
             [P('React / Vite  &nbsp;&nbsp; Express / Node.js  &nbsp;&nbsp; MongoDB / Mongoose','Deck')],
             [Spacer(1,30)],
             [P('ACCOUNT-BASED TASK MANAGEMENT','Sub')],
             [P('Ritish Kapahi  |  Full-stack web application','Deck')]],colWidths=[7.2*inch])
cover.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),NAVY),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),13),('BOTTOMPADDING',(0,0),(-1,-1),11)]))
story += [Spacer(1,1.35*inch),cover,PageBreak()]

story += [P('01  /  BASIC','Sub'),P('What is Daymark?','Section'),
 P('Daymark is a task workspace for organizing work by subject and subcategory. A task can include a due date, priority, notes, and completion status. The dashboard brings together today’s work, weekly progress, a planner, a monthly calendar, and subject-level progress.','Body2'),
 P('A person can create an account, sign in, and use the workspace across devices. The React client talks to an Express API. MongoDB stores account records, task data, subject data, and login sessions.','Body2'),
 P('The tools in everyday language','Sub')]
rows=[[P('TOOL','CellHead'),P('ROLE','CellHead')],[P('<b>React + Vite</b>','Cell'),P('Build and serve the interactive browser interface.','Cell')],[P('<b>Node.js + Express</b>','Cell'),P('Handle API requests, sessions, validation, and static production assets.','Cell')],[P('<b>MongoDB + Mongoose</b>','Cell'),P('Store accounts, subjects, tasks, and persisted sessions.','Cell')],[P('<b>bcryptjs + Zod</b>','Cell'),P('Hash passwords and validate incoming request data.','Cell')]]
t=Table(rows,colWidths=[1.75*inch,5.0*inch],repeatRows=1)
t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),NAVY),('BACKGROUND',(0,1),(-1,-1),PALE),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,PALE]),('GRID',(0,0),(-1,-1),.35,colors.HexColor('#D5E1E6')),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
story += [t,Spacer(1,12),P('A task from entry to storage','Sub')]
flow=Table([[P('BROWSER<br/><font size="8">React form</font>','Cell'),P('API<br/><font size="8">Express + Zod</font>','Cell'),P('ACCESS<br/><font size="8">Session owner</font>','Cell'),P('DATABASE<br/><font size="8">MongoDB</font>','Cell')]],colWidths=[1.68*inch]*4)
flow.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),MINT),('TEXTCOLOR',(0,0),(-1,-1),NAVY),('ALIGN',(0,0),(-1,-1),'CENTER'),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('BOX',(0,0),(-1,-1),.5,TEAL),('INNERGRID',(0,0),(-1,-1),.5,colors.white),('TOPPADDING',(0,0),(-1,-1),16),('BOTTOMPADDING',(0,0),(-1,-1),16)]))
story += [flow,Spacer(1,10),P('The server derives ownership from the signed-in session. A browser request does not choose the account that owns its records.','Small2'),PageBreak()]

story += [P('02  /  MODERATE','Sub'),P('How the application is organized','Section')]
rows=[[P('LAYER','CellHead'),P('RESPONSIBILITY','CellHead')],[P('<b>src/Auth.jsx</b>','Cell'),P('Signup and login interface, form state, and API submission.','Cell')],[P('<b>src/App.jsx</b>','Cell'),P('Workspace UI state, auth bootstrap, task edits, and queued cloud saves.','Cell')],[P('<b>server/index.js</b>','Cell'),P('Express configuration, auth and workspace API, middleware, and production static serving.','Cell')],[P('<b>server/src/models.js</b>','Cell'),P('Mongoose User, Subject, and Task schemas and indexes.','Cell')]]
t=Table(rows,colWidths=[2.1*inch,4.65*inch],repeatRows=1);t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),NAVY),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,PALE]),('GRID',(0,0),(-1,-1),.35,colors.HexColor('#D5E1E6')),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
story += [t,Spacer(1,14),P('Account and workspace flow','Sub')]
steps=[('01','SIGN UP','Email and password are validated. The server hashes the password and creates the user.'),('02','SESSION','The server rotates a session ID and stores the session in MongoDB.'),('03','LOAD','The browser requests its workspace with the HttpOnly session cookie.'),('04','EDIT','Task and subject changes are validated and saved for that account.'),('05','RETURN','Signing in again reloads account data from MongoDB.') ]
for n,title,body in steps:
    row=Table([[P(n,'Sub'),P('<b>'+title+'</b><br/>'+body,'Body2')]],colWidths=[.55*inch,6.15*inch])
    row.setStyle(TableStyle([('BACKGROUND',(0,0),(0,0),MINT),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),3)]))
    story.append(row)
story += [PageBreak(),P('03  /  ADVANCED','Sub'),P('Engineering choices and deployment','Section'),
 P('Security foundations','Sub'),P('Passwords are bcrypt hashed. Server sessions live in MongoDB. Cookies are HttpOnly, SameSite Strict, and Secure in production. Auth endpoints are rate-limited. Helmet adds security headers. Zod validates request bodies. Ownership filters use the authenticated user ID. CORS and unsafe-request Origin checks use the configured app origin.','Body2'),
 P('Data integrity and trade-offs','Sub'),P('Compound indexes support account-scoped lookups. Client IDs let the browser save records before it knows MongoDB IDs. Workspace saves are full snapshots capped at 5,000 tasks. Saves are serialized in one browser tab, but separate devices can still submit stale snapshots. Cross-device conflict detection and transactional snapshot writes remain future work.','Body2'),
 P('Deployment','Sub'),P('The Render blueprint builds the Vite client and runs Express in one Node service. The service needs an Atlas URI, an HTTPS CLIENT_ORIGIN, and a generated session secret. Health and readiness routes are available at /healthz and /readyz.','Body2'),
 P('Verification status','Sub'),P('The production client build passed. Dependency audit reported zero known vulnerabilities after dependency updates. Automated tests cover date helpers and dashboard rendering. Atlas-backed auth tests, cross-account access tests, browser end-to-end coverage, and a live deployment still need to be run with real deployment configuration.','Body2'),
 P('Next engineering steps','Sub')]
for x in ['Add workspace revision checks and transactional writes for cross-device conflicts.','Use a shared rate-limit store before running multiple instances.','Add Atlas integration tests for signup, login, session expiry, and account isolation.','Add browser end-to-end tests and password reset / email verification flows.']:
    story.append(P('-  '+x,'Body2'))
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print(OUT)
