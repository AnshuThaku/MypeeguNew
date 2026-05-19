import React, { useState } from 'react';
import { 
  Button, CircularProgress, Snackbar, Alert, Dialog, 
  DialogTitle, DialogContent, DialogActions, Typography 
} from '@mui/material';
import { VisibilityRounded, CloseRounded, PrintRounded } from '@mui/icons-material';

// ⚠️ Make sure aapka axios instance yahan sahi se import ho
import myPeeguAxios from '../../../../../utils/myPeeguAxios';

const BulkIEPDownloadButton = ({ schoolId, academicYear, className, section }) => {
  const [isFetching, setIsFetching] = useState(false); 
  const [openModal, setOpenModal] = useState(false);
  const [iepList, setIepList] = useState([]);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const handleCloseToast = () => setToast({ ...toast, open: false });

  // 🟢 HELPER: Safely converts "Yes"/"No" strings to Booleans
  const isYes = (val) => String(val).trim().toLowerCase() === 'yes' || val === true;

  const handleFetchData = async () => {
    try {
      setIsFetching(true);
      
      const response = await myPeeguAxios.get('/resources/v1/export-section-report', {
        params: { schoolId, academicYear, className, section }
      });

      const resData = response.data?.success ? response.data : response;

      if (resData && resData.data && resData.data.length > 0) {
        setIepList(resData.data);
        setOpenModal(true); 
      } else {
        setToast({ open: true, message: 'No IEP records found for this section.', severity: 'warning' });
      }

    } catch (error) {
      console.error("Fetch failed:", error);
      setToast({ open: true, message: 'Failed to fetch IEP records. Server error.', severity: 'error' });
    } finally {
      setIsFetching(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* 🔴 CRITICAL PRINT CSS INJECTION 🔴 */}
      <style>
        {`
          /* SCREEN DISPLAY RULES */
          #iep-print-container { display: none; }

          @media print {
            body * { visibility: hidden; }
            
            /* Removes Browser Header/Footer (Date, URL, etc.) */
            @page { size: A4; margin: 0mm; }

            html, body { background-color: #ffffff !important; margin: 0 !important; padding: 0 !important; }

            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
              box-sizing: border-box;
            }

            /* Main Print Container */
            #iep-print-container {
              display: block !important;
              position: absolute;
              left: 0; top: 0;
              width: 100% !important;
              padding: 15mm 15mm;
            }

            #iep-print-container, #iep-print-container * {
              visibility: visible !important;
            }

            .print-page-wrapper { page-break-after: always; break-after: page; width: 100%; padding-bottom: 20px; }
            .print-page-wrapper:last-child { page-break-after: auto; break-after: auto; }

            /* Fonts & Tables */
            .report-text { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif !important; color: #1E293B !important; }
            table { display: table !important; width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 11px; }
            tr { display: table-row !important; page-break-inside: avoid; }
            th, td { display: table-cell !important; border: 1px solid #CBD5E1 !important; padding: 6px 8px !important; text-align: left; vertical-align: top; }
            th { background-color: #F8FAFC !important; color: #475569 !important; font-weight: 700; text-transform: uppercase; font-size: 10px; }

            /* Headers & Titles */
            .brand-header-table { border-bottom: 3px solid #1D4ED8 !important; margin-bottom: 20px; }
            .brand-header-table td { border: none !important; padding: 0 0 10px 0 !important; }
            
            .section-header {
              background-color: #F1F5F9 !important; border-left: 4px solid #3B82F6 !important;
              padding: 6px 10px; margin: 15px 0 10px 0; font-size: 12px; font-weight: 800;
              color: #1E3A8A !important; text-transform: uppercase;
            }

            /* Cards Layout */
            .cards-layout-table { margin-bottom: 15px; border-spacing: 12px 0; margin-left: -12px; width: calc(100% + 12px); border-collapse: separate; }
            .cards-layout-table td { border: 1px solid #CBD5E1 !important; border-radius: 6px !important; padding: 0 !important; }
            .card-header { background-color: #F8FAFC !important; border-bottom: 1px solid #CBD5E1 !important; padding: 8px 10px; font-size: 11px; font-weight: 800; color: #1E293B !important; }
            .card-body { padding: 10px; font-size: 11px; line-height: 1.5; color: #334155 !important; }

            /* Badges */
            .status-badge { display: inline-block !important; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; }
            .badge-primary { background-color: #EFF6FF !important; color: #1D4ED8 !important; }
            .badge-success { background-color: #DCFCE7 !important; color: #166534 !important; border: 1px solid #BBF7D0 !important; }
            .badge-neutral { background-color: #F1F5F9 !important; color: #64748B !important; border: 1px solid #E2E8F0 !important; }
            
            /* Lists */
            ul { margin: 5px 0 0 15px !important; padding: 0 !important; }
            li { margin-bottom: 4px !important; }
          }
        `}
      </style>

      {/* ----------------------------------------------------------------------
          SCREEN UI (Button & Modal)
          ---------------------------------------------------------------------- */}
      <Button
        variant="contained"
        onClick={handleFetchData}
        disabled={isFetching}
        startIcon={isFetching ? <CircularProgress size={20} color="inherit" /> : <VisibilityRounded />}
        sx={{ bgcolor: '#10B981', '&:hover': { bgcolor: '#059669' }, borderRadius: '8px', textTransform: 'none', fontWeight: 700, px: 3, py: 1 }}
      >
        {isFetching ? 'Loading Data...' : `Preview ${section} IEPs`}
      </Button>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#F8FAFC' }}>
          <Typography variant="h6" fontWeight="bold">IEP Ready to Print</Typography>
          <Button startIcon={<CloseRounded />} onClick={() => setOpenModal(false)} color="error" />
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body1" sx={{ textAlign: 'center', py: 2 }}>
            Successfully loaded <b>{iepList.length} student records</b>. Ready to generate the official bulk PDF.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
          <Button onClick={() => setOpenModal(false)} variant="outlined" color="inherit">Cancel</Button>
          <Button onClick={handlePrint} variant="contained" color="primary" startIcon={<PrintRounded />}>
            Print Official Report
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={handleCloseToast}>
        <Alert onClose={handleCloseToast} severity={toast.severity} variant="filled">
          {toast.message}
        </Alert>
      </Snackbar>

      {/* ----------------------------------------------------------------------
          HIDDEN PRINT UI (Rendered only on window.print)
          ---------------------------------------------------------------------- */}
      <div id="iep-print-container" className="report-text">
        {iepList.map((studentRaw, idx) => {
          
          // 🟢 Safely extract deeply nested JSON data
          const profile = studentRaw.studentProfile || {};
          const iep = studentRaw.iepData || studentRaw || {}; 
          const evalDetails = iep.evaluationDetails || {};
          
          // 🟢 PLOP Fallback Logic: Check both object format AND string format
          const plop = iep.plopAnalysis || evalDetails.plopAnalysis || {};
          const plopStringFallback = evalDetails.plop || ''; 

          const support = iep.supportNeeds || {};
          const accomm = support.accommodations || {};
          const trans = support.transitionPlanning || {};
          const place = support.placement || {};
          const goals = iep.aiGeneratedGoals || [];

          return (
            <div key={profile._id || idx} className="print-page-wrapper">
              
              {/* 1. Header Area with Favicon Logo */}
              <table className="brand-header-table">
                <tbody>
                  <tr>
                    <td style={{ width: '25%', verticalAlign: 'middle' }}>
                      <img 
                        src="/favicon.png" 
                        alt="MyPeegu Logo" 
                        style={{ height: '45px', objectFit: 'contain' }} 
                      />
                    </td>
                    <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'middle' }}>
                      <div style={{ fontSize: '18px', fontWeight: 800 }}>INDIVIDUALIZED EDUCATION PROGRAM</div>
                      <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748B' }}>CONFIDENTIAL STUDENT REPORT</div>
                    </td>
                    <td style={{ width: '25%', textAlign: 'right', fontWeight: 'bold', verticalAlign: 'middle', color: '#475569' }}>
                       🏫 SCHOOL LOGO
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* 2. Student Profile */}
              <div className="section-header">Student Profile</div>
              <table style={{ marginBottom: '20px' }}>
                <tbody>
                  <tr>
                    <th style={{ width: '15%', backgroundColor: '#F1F5F9' }}>Student Name</th>
                    <td style={{ width: '35%', fontWeight: 'bold', textTransform: 'uppercase' }}>{profile.studentName || 'N/A'}</td>
                    <th style={{ width: '15%', backgroundColor: '#F1F5F9' }}>Grade & Section</th>
                    <td style={{ width: '35%' }}>Class {className || '6'} - {section || 'A'}</td>
                  </tr>
                </tbody>
              </table>

              {/* 3. Evaluation Summary (PLOP & Diagnosis) */}
              <div className="section-header">Evaluation Summary</div>
              <table className="cards-layout-table" style={{ width: '100%', marginBottom: '10px' }}>
                <tbody>
                  <tr>
                    <td>
                      <div className="card-header">Present Level of Performance (PLOP) & Diagnosis</div>
                      <div className="card-body">
                        <strong style={{ color: '#0F172A' }}>Diagnosis:</strong> {evalDetails.diagnosis || 'N/A'}<br/><br/>
                        <strong style={{ color: '#0F172A' }}>PLOP:</strong>
                        
                        {/* 🟢 Bulletproof PLOP Rendering */}
                        {Object.keys(plop).length > 0 ? (
                          <ul>
                            {plop.physical && <li><b>Physical:</b> {plop.physical}</li>}
                            {plop.social && <li><b>Social:</b> {plop.social}</li>}
                            {plop.emotional && <li><b>Emotional:</b> {plop.emotional}</li>}
                            {plop.cognitive && <li><b>Cognitive:</b> {plop.cognitive}</li>}
                            {plop.language && <li><b>Language:</b> {plop.language}</li>}
                          </ul>
                        ) : plopStringFallback ? (
                          <div dangerouslySetInnerHTML={{ __html: plopStringFallback }} style={{ marginTop: '5px' }} />
                        ) : (
                          <span style={{ marginLeft: '5px' }}>N/A</span>
                        )}

                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* 4. Strengths & Weaknesses (2-Column) */}
              <table className="cards-layout-table" style={{ marginBottom: '10px' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '50%' }}>
                      <div className="card-header">🧠 Cognitive Strengths</div>
                      <div className="card-body">{evalDetails.cognitiveStrengths || 'N/A'}</div>
                    </td>
                    <td style={{ width: '50%' }}>
                      <div className="card-header">⚠️ Challenges & Weaknesses</div>
                      <div className="card-body">{evalDetails.strengthsWeaknesses || 'N/A'}</div>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* 5. Actionable Recommendations (Full Width) */}
              <table className="cards-layout-table">
                <tbody>
                  <tr>
                    <td>
                      <div className="card-header">📋 Actionable Recommendations</div>
                      <div className="card-body">{evalDetails.recommendations || 'N/A'}</div>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* 6. AI Generated Goals */}
              <div className="section-header">AI Generated ICP Goals</div>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '20%' }}>Domain</th>
                    <th style={{ width: '15%' }}>Goal Type</th>
                    <th style={{ width: '65%' }}>Target Goal Description</th>
                  </tr>
                </thead>
                <tbody>
                  {goals && goals.length > 0 ? (
                    goals.map((goal, gIdx) => (
                      <tr key={gIdx}>
                        <td style={{ fontWeight: 'bold' }}>{goal.domain}</td>
                        <td>
                          {/* Adds spaces to CamelCase words like "ShortTerm" -> "Short Term" */}
                          <span className="status-badge badge-primary">
                            {goal.goalType?.replace(/([A-Z])/g, ' $1').trim()}
                          </span>
                        </td>
                        <td>{goal.goalDescription}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', color: '#94A3B8', fontStyle: 'italic', padding: '15px !important' }}>
                        No pending goals generated or saved for this target student.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* 7. Support & Accommodations Framework (4-Column Space-Saver) */}
              <div className="section-header">Support & Accommodations Framework</div>
              <table>
                <tbody>
                  <tr>
                    <th style={{ width: '35%' }}>Special Education Classes</th>
                    <td style={{ width: '15%' }}>{isYes(accomm.specialEducationClasses) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                    <th style={{ width: '35%' }}>Behavioral Interventions</th>
                    <td style={{ width: '15%' }}>{isYes(accomm.behavioralInterventions) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                  <tr>
                    <th>1-1 w/ HRT/CT</th>
                    <td>{isYes(accomm.oneOnOneHRT) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                    <th>Focus Classes / Remedial</th>
                    <td>{isYes(accomm.focusClasses) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                  <tr>
                    <th>Accommodations in School</th>
                    <td>{isYes(accomm.accommodationsInSchool) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                    <th>Assistive Technology</th>
                    <td>{isYes(accomm.assistiveTechnology) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                  <tr>
                    <th>Transition Planning</th>
                    <td>{isYes(trans.transitionPlanning) || isYes(iep.transitionPlanning) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                    <th>Community Experience</th>
                    <td>{isYes(trans.communityExperience) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                  <tr>
                    <th>Activities of Daily Living</th>
                    <td>{isYes(trans.activitiesOfDailyLiving) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                    <th>Functional/Vocational Assistance</th>
                    <td>{isYes(trans.functionalVocationalAssistance) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                  <tr>
                    <th>Placement with SEND</th>
                    <td>{isYes(place.placementWithSEND) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                    <th>Individual Sessions</th>
                    <td>{isYes(place.individualSessions) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                  <tr>
                    <th>Group Sessions</th>
                    <td colSpan="3">{isYes(place.groupSessions) ? <span className="status-badge badge-success">Yes</span> : <span className="status-badge badge-neutral">No</span>}</td>
                  </tr>
                </tbody>
              </table>

              {/* 8. Footer */}
              <div style={{ textAlign: 'center', fontSize: '9px', color: '#94A3B8', borderTop: '1px solid #F1F5F9', paddingTop: '10px', marginTop: '20px' }}>
                Generated by MyPeegu AI &bull; Confidential &bull; Official Report
              </div>

            </div>
          );
        })}
      </div>
    </>
  );
};

export default BulkIEPDownloadButton;